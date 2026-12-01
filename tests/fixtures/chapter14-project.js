// Copyright © 2026 Christopher Snow
// Test-only copy of exact Chapter VI fixture (f417ab7), scoped XIV; no product integration.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {assets,factories} from "../../tools/course-runner.js";
import {compileObject} from "../../site/course/compiler.js";
import {readElf} from "../../site/course/elf.js";
export const folderSource=(folder,name)=>readFile(new URL("../../content/chapter-14/"+folder+"/"+name,import.meta.url),"utf8");
export const files=async(folder,names)=>Object.fromEntries(await Promise.all(names.map(async n=>[n,await folderSource(folder,n)])));
export const hash=data=>createHash("sha256").update(data).digest("hex");
export const defaultScript=assets.script;
export async function assemble(source,filename,{relax=false}={}){
 const logs=[];const log=x=>logs.push(x);
 const as=await factories.as({noInitialRun:true,print:log,printErr:log,wasmBinary:assets.as});
 const output=filename.replace(/\.s$/,".o");
 const args=["-march=rv64gc","-mabi=lp64d",relax?"-mrelax":"-mno-relax","-g",filename,"-o",output];
 as.FS.writeFile(filename,source);let status;
 try{status=as.callMain(args);}catch(e){throw Error("Assembler "+filename+": "+logs.join("\n"));}
 if(status)throw Error("Assembler "+filename+": "+logs.join("\n"));
 return {bytes:as.FS.readFile(output).slice(),args};
}
export async function compileProjects(project,{relax=false}={}){
 const objects={},commands=[];
 for(const [name,source] of Object.entries(project)){
  if(name.endsWith(".ld"))continue;
  let bytes,args;
  if(name.endsWith(".c")){bytes=(await compileObject(assets.compiler,source,name)).bytes;args=["-c","-nostdinc","-fno-common",name];}
  else ({bytes,args}=await assemble(source,name,{relax}));
  objects[name.replace(/\.[cs]$/,".o")]=bytes;commands.push([name.endsWith(".c")?"TinyCC WASM compile_program":"GNU as WASM",...args]);
  assert.equal(readElf(bytes).view.getUint16(16,true),1);
 }
 return {objects,commands};
}
export async function linkObjects(objects,{relax=false,script=defaultScript,scriptName="user.ld"}={}){
 const logs=[];const log=x=>logs.push(x);
 const ld=await factories.ld({noInitialRun:true,print:log,printErr:log,wasmBinary:assets.ld});
 for(const [name,bytes] of Object.entries(objects))ld.FS.writeFile(name,bytes);
 ld.FS.writeFile(scriptName,script);
 const args=[relax?"--relax":"--no-relax","--require-defined=_start","-T",scriptName,...Object.keys(objects),"-o","project.elf"];
 let status;
 try{status=ld.callMain(args);}catch(e){throw Error("Linker: "+logs.join("\n"));}
 if(status)throw Error("Linker: "+logs.join("\n"));
 return {elf:ld.FS.readFile("project.elf").slice(),args,diagnostics:logs.join("\n")};
}
export async function buildProject(project,options={}){
 const {objects,commands}=await compileProjects(project,{relax:!!options.assemblerRelax});
 const actual={...options,...(project["layout.ld"]?{script:project["layout.ld"],scriptName:"layout.ld"}:{})};
 const linked=await linkObjects(objects,actual);
 return {...linked,objects,commands:[...commands,["GNU ld WASM",...linked.args]],files:project,manifest:{files:Object.fromEntries(Object.entries(project).map(([n,s])=>[n,hash(s)])),scriptName:actual.scriptName??"user.ld",scriptHash:hash(actual.script??defaultScript),relax:!!options.relax,assemblerRelax:!!options.assemblerRelax,objects:Object.fromEntries(Object.entries(objects).map(([n,b])=>[n,hash(b)])),elf:hash(linked.elf)}};
}
export const symbol=(b,n)=>BigInt(readElf(b.elf).symbols.get(n).value);
export function relocations(bytes){
 const e=readElf(bytes),rows=[];
 for(const sec of e.sections.filter(s=>s.type===4)){
  assert.equal(sec.entrySize,24);const table=e.tables.get(sec.link);
  for(let o=sec.offset;o<sec.offset+sec.size;o+=24){
   const info=e.view.getBigUint64(o+8,true),s=table[Number(info>>32n)];
   rows.push({section:e.sections[sec.info].name,offset:e.view.getBigUint64(o,true),type:Number(info&0xffffffffn),symbol:s.name||e.sections[s.section]?.name||"",symbolSection:s.section,addend:e.view.getBigInt64(o+16,true)});
  }
 }
 return rows;
}
export function segments(bytes){
 const e=readElf(bytes),v=e.view,off=Number(v.getBigUint64(32,true)),size=v.getUint16(54,true),count=v.getUint16(56,true);
 return Array.from({length:count},(_,i)=>{const o=off+i*size;return {type:v.getUint32(o,true),flags:v.getUint32(o+4,true),offset:v.getBigUint64(o+8,true),vaddr:v.getBigUint64(o+16,true),paddr:v.getBigUint64(o+24,true),filesz:v.getBigUint64(o+32,true),memsz:v.getBigUint64(o+40,true),align:v.getBigUint64(o+48,true)}});
}
export function instruction(bytes,pc){const e=readElf(bytes);return e.view.getUint32(e.offset(Number(pc)),true);}
