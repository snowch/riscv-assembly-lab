// The explicit build options belong to the same editable project snapshot as
// the named source files, including its visible linker script.
import { sourceZip, artifactZip, readSourceZip } from "./zip.js";
export function projectOptions(options, files) {
  if (!options || typeof options !== "object" || Array.isArray(options) ||
      Object.keys(options).some(k => !["march","mabi","assemblerRelax","linkerRelax","linkerScript"].includes(k)) ||
      (options.march !== undefined && options.march !== "rv64gc") ||
      (options.mabi !== undefined && options.mabi !== "lp64d") ||
      typeof options.assemblerRelax !== "boolean" || typeof options.linkerRelax !== "boolean")
    throw new Error("Expected RV64GC/LP64D and explicit boolean relaxation options.");
  const scripts = files.filter(f => f.name.endsWith(".ld"));
  if (scripts.length !== 1 || options.linkerScript !== scripts[0].name)
    throw new Error("The selected linker script must be the explicit .ld project file.");
  return {march:"rv64gc",mabi:"lp64d",assemblerRelax:options.assemblerRelax,linkerRelax:options.linkerRelax,linkerScript:options.linkerScript};
}
export function projectArchive(snapshot) {
  const entries=Object.fromEntries(snapshot.files.map(f=>[f.name,f.source]));
  if(snapshot.buildOptions) {
    entries["project-options.json"]=JSON.stringify({schema:1,entry:snapshot.entry,buildOptions:projectOptions(snapshot.buildOptions,snapshot.files)},null,2)+"\n";
  }
  return sourceZip(entries);
}
// Actual export is separate from source-only import. Controller verifies the
// current build fingerprint; no binary or metadata is substituted into a run.
export function projectEvidenceArchive(snapshot,build,pins={}){
  const artifact=build?.project?.artifact,objects=build?.project?.artifactObjects;
  if(!artifact||!(build.elf instanceof Uint8Array)||!Array.isArray(objects)||objects.length!==artifact.objects.length||
     objects.some((o,i)=>o.name!==artifact.objects[i].name||!(o.bytes instanceof Uint8Array)||o.bytes.length!==artifact.objects[i].bytes))
    throw new Error("No complete current linked build evidence is available.");
  const options=projectOptions(snapshot.buildOptions,snapshot.files);
  const files=Object.fromEntries(snapshot.files.map(f=>[f.name,f.source]));
  const toolRecords=(artifact.tools??[]).map(t=>({...t,pinnedIdentity:pins[t.name]?.sha256===t.sha256?pins[t.name].identity:null}));
  return artifactZip({...files,"project-options.json":JSON.stringify({schema:1,entry:snapshot.entry,buildOptions:options},null,2)+"\n",
   ...Object.fromEntries(objects.map(o=>[o.name,o.bytes])),"project.elf":build.elf,
   "build.json":JSON.stringify({schema:1,entry:snapshot.entry,buildOptions:options,commands:build.project.commands,files:artifact.files,objects:artifact.objects,elf:artifact.elf,loadedTools:toolRecords},null,2)+"\n"});
}
export async function readProjectArchive(blob, selected) {
  const explicit=Boolean(selected.buildOptions);
  const imported=await readSourceZip(blob,{explicitProject:explicit});
  let buildOptions;
  if(explicit){
    let metadata;
    try{metadata=JSON.parse(imported["project-options.json"]);}catch{throw new Error("The archive must contain its explicit project-options.json.");}
    if(!metadata||metadata.schema!==1||metadata.entry!==selected.entry||Object.keys(metadata).some(k=>!["schema","entry","buildOptions"].includes(k)))
      throw new Error("Project entry or archive metadata does not match this project.");
    buildOptions=projectOptions(metadata.buildOptions,selected.files);
    delete imported["project-options.json"];
  }
  const names=selected.files.map(f=>f.name);
  if(Object.keys(imported).length!==names.length||names.some(name=>!Object.hasOwn(imported,name)))
    throw new Error("This archive must contain every source file of the selected project, with exact names.");
  return {files:imported,...(explicit?{buildOptions}:{})};
}

// Only link an actual tool-emitted file:line for a named current input. A
// linker object/section offset does not establish a source line.
export function projectDiagnosticLocation(message, snapshot) {
  for(const match of message.matchAll(/(?:^|\s)([a-zA-Z0-9_-]+\.(?:s|c|ld)):(\d+)(?=:|\s|$)/g)){
    const file=snapshot.files.find(f=>f.name===match[1]),line=Number(match[2]);
    if(file&&Number.isSafeInteger(line)&&line>=1&&line<=file.source.split("\n").length)
      return {file:file.name,line,label:message};
  }
  return null;
}
