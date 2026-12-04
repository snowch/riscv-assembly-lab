// Copyright © 2026 Christopher Snow
// Content-only adapter for the coordinated optional host-source workspace.
// It does not register a browser target, control an editor, or activate routes.
import {readFile} from "node:fs/promises";

const root=new URL("../content/chapter-13/",import.meta.url);
const fixtures=new URL("../tests/fixtures/chapter13/",import.meta.url);
const readJson=async name=>JSON.parse(await readFile(new URL(name,root),"utf8"));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const repo="https://github.com/snowch/riscv-assembly-lab";
const expectedBase=["main.c","CMakeLists.txt","build.sh","acquire.sh"];
const expectedAsm=["main.c","lab.S","CMakeLists.txt","build.sh","acquire.sh"];

async function exactProject(project,folder,workflow){
 const names=folder==="board-led"?expectedBase:expectedAsm;
 const artifacts=folder==="board-led"?["pico2_led.elf","pico2_led.uf2"]:workflow.artifactNames;
 if(project.folder!==folder||project.entry!=="main.c"||
    !same(project.files,names)||!same(project.exportFiles,names)||
    !same(project.artifacts,artifacts))
   throw new Error("Unexpected optional host source manifest: "+folder);
 const files=await Promise.all(names.map(async name=>({
  name,source:await readFile(new URL(folder+"/"+name,root),"utf8")
 })));
 return {
  id:folder,entry:project.entry,files,exportFiles:[...names],target:project.target,
  host:{
   prerequisites:workflow.hostPrerequisites,
   setupCommands:[
    "unzip "+folder+"-source.zip -d "+folder+"-current",
    "cd "+folder+"-current",
    'TOOLS="$PWD/../rv32-tools"',
    'bash acquire.sh "$TOOLS"'
   ],
   buildCommand:'bash build.sh "$TOOLS/pico-sdk" "$TOOLS/toolchain" "$TOOLS/picotool" "$PWD/build-fresh"',
   currentExportCommands:[
    "sha256sum "+names.join(" ")+" > current-source.sha256",
    "tar -czf ../"+folder+"-current.tar.gz "+names.join(" ")
   ],
   artifacts:[...artifacts],
   artifactState:"Only the host can build these current sources; no browser build or physical result.",
   physicalEvidence:workflow.physicalEvidence
  },
  recordedArtifacts:workflow.recordedArtifacts[folder],
  ...(Object.hasOwn(project,"expectedSerial")?{expectedSerial:project.expectedSerial}:folder==="rv32-sum"?{expectedSerial:"sum=0x00000006\n"}:{})
 };
}

async function positiveChecker(checker){
 const files=await Promise.all(checker.files.map(async name=>({
  name,source:await readFile(new URL(name,fixtures),"utf8")
 })));
 return {...checker,files,scope:"Separate ordinary CPU-only checker of the current lab.S, not firmware, USB transport, or board execution."};
}

export async function loadChapter13HostContent(){
 const workflow=await readJson("host-workflow.json");
 const units=[];
 for(const [index,id] of workflow.units.entries()){
  const spec=await readJson(id+".json");
  if(spec.id!==id||spec.optional!==true)throw new Error("Expected optional authored unit "+id);
  const activity={
   id,unit:"13."+(index+1),title:spec.title,summary:spec.summary,
   before:spec.before,
   task:id==="peripheral-call"?"Change pulse width 20/100/300 and compare the recorded independent caller log.":spec.experiment.task,
   hint:spec.experiment.hint,caseColumns:spec.caseColumns,cases:spec.cases,setup:spec.setup,
   project:await exactProject(spec.projects.starter,id,workflow),
   physicalEvidence:workflow.physicalEvidence,
   checkerStatus:id==="rv32-sum"?"Separate current ordinary host checker.":"Prior recorded independent qualification only; no current runtime/checker action in this adapter."
  };
  if(id==="rv32-sum"){
   const follow=spec.followUp,model=follow.conceptualModel;
   activity.checker=await positiveChecker(workflow.ordinaryCheckers.sum);
   activity.decimalFollowUp={
    id:follow.id,title:follow.title,withinUnit:activity.unit,before:follow.before,
    task:follow.experiment.task,
    hint:"Build/export the exact five current firmware files and compare the expected serial text, not a physical observation. No flash required. Check your current lab.S using the separate ordinary CPU-only checker.",
    caseColumns:follow.caseColumns,cases:follow.cases,
    // Exact approved illustrative arithmetic, not a trace or hardware state.
    conceptualModel:{label:model.label,inputUnsigned:model.inputUnsigned,initialTerminator:model.initialTerminator,
      columns:model.columns,steps:model.steps,buffer:model.buffer,
      returnedIndex:model.returnedIndex,zero:model.zero,prefix:model.prefix},
    variants:await Promise.all(workflow.decimalVariants.map(async key=>{
     const folder=key==="starter"?"rv32-sum-decimal":"rv32-sum-decimal-"+key;
     return {key,...await exactProject(follow.projects[key],folder,workflow)};
    })),
    checker:await positiveChecker(workflow.ordinaryCheckers.decimal)
   };
  }
  units.push(activity);
 }
 const records=Object.fromEntries(Object.entries(workflow.records).map(([key,value])=>[
  key,{...value,link:repo+"/blob/"+value.commit+"/"+value.path,
   raw:"https://raw.githubusercontent.com/snowch/riscv-assembly-lab/"+value.commit+"/"+value.path}
 ]));
 return {scope:workflow.scope,physicalEvidence:workflow.physicalEvidence,pins:workflow.pins,
  licensing:workflow.licensing,records,units};
}
