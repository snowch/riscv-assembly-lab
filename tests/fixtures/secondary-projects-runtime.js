// Copyright © 2026 Christopher Snow
// Test-only exact pinned GNU/TinyCC multi-object construction. Inputs remain
// actual edited complete visible files. No learner wrapper or injected caller.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {assets,factories,execute,build} from "../../tools/course-runner.js";
import {compileObject} from "../../site/course/compiler.js";
import {buildProgram} from "../../site/build.js";
import {readElf} from "../../site/course/elf.js";
import {registerIndex} from "../../site/course/model.js";
import {observedBytes,resolveBreakpoints} from "../../site/course/debugging.js";
export const sha=x=>createHash("sha256").update(x).digest("hex");
export const u=x=>BigInt.asUintN(64,BigInt(x));
export const bytes64=x=>Array.from({length:8},(_,i)=>Number((u(x)>>BigInt(i*8))&255n));
export const packed=values=>values.flatMap(bytes64);
export const r=(vm,n)=>vm.read_register(typeof n==="number"?n:registerIndex(n));
export const regs=(vm,m)=>{for(const [n,v] of Object.entries(m))assert.equal(r(vm,n),u(v),n);};
export const saved=vm=>Object.fromEntries(Array.from({length:12},(_,i)=>["s"+i,r(vm,"s"+i)]));
export const sym=(b,n)=>BigInt(readElf(b.elf).symbols.get(n).value);
export const memory=(vm,a,v)=>assert.deepEqual(observedBytes(vm,a,v.length),v);
export const linePC=(b,s,text)=>resolveBreakpoints(b,{lines:[s.split("\n").findIndex(x=>x.trim()===text)+1]})[0];
export const dir=(n,name="")=>new URL(`../../content/chapter-${n}/followup-objectives/${name?name+"/":""}`,import.meta.url);
export const file=(n,name)=>readFile(new URL(name,dir(n)),"utf8");
export async function config(n,name){return JSON.parse(await readFile(new URL("cases.json",dir(n,name)),"utf8"));}
async function assemble(source,filename){
 const logs=[];const report=l=>logs.push(l);
 const as=await factories.as({noInitialRun:true,print:report,printErr:report,wasmBinary:assets.as});
 as.FS.writeFile(filename,source);
 assert.equal(as.callMain(["-march=rv64gc","-mabi=lp64d","-mno-relax","-g",filename,"-o","object.o"]),0,logs.join("\n"));
 return as.FS.readFile("object.o").slice();
}
export async function objectProject(files){
 assert.equal(Object.keys(files).length,2,"exactly the two visible files");
 const [c]=Object.keys(files).filter(n=>n.endsWith(".c"));assert.ok(c&&files["start.s"]);
 const [start,other]=await Promise.all([assemble(files["start.s"],"start.s"),compileObject(assets.compiler,files[c],c)]);
 for(const o of [start,other.bytes]){const elf=readElf(o);assert.equal(elf.machine,243);assert.equal(elf.elfClass,2);}
 const object=c.replace(/\.c$/,".o"),objects={[object]:other.bytes};
 const b=await buildProgram(files["start.s"],{...assets,debug:true,objects},factories,"start.s");
 return {...b,objects:{"start.o":start,...objects},files};
}
export async function project(n,name,manifest,inputs,repair=false){
 const entries=repair?manifest.repairFiles:manifest.files;
 const files=Object.fromEntries(await Promise.all(entries.map(async o=>[o.path,await readFile(new URL(o.sourceFile,dir(n,name)),"utf8")])));
 const edits=manifest.sourceEdits["start.s"],map=new Map(edits.map((line,i)=>[line,line.slice(0,line.lastIndexOf(line.startsWith(".dword")?" ":",")+1)+inputs[i]]));
 let count=0;files["start.s"]=files["start.s"].split("\n").map(line=>{const replacement=map.get(line.trim());if(replacement===undefined)return line;count++;return line.match(/^\s*/)[0]+replacement;}).join("\n");
 assert.equal(count,edits.length);
 return files;
}
export async function restore(files,n,name,manifest){
 const good=Object.fromEntries(await Promise.all(manifest.files.filter(o=>o.path.endsWith(".c")).map(async o=>[o.path,await readFile(new URL(o.sourceFile,dir(n,name)),"utf8")])));
 return {...files,...good};
}
function finish(vm,output){
 for(let i=0;i<1200;i++){
  if(output.replaceAll("\r","").includes("workbench; echo __COURSE_DONE__\n__COURSE_DONE__")){assert.doesNotMatch(output,/usertrap\(\)/);return;}
  vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);
 }
 assert.fail("actual process did not complete");
}
async function observe(b,fn,start="_start"){
 const pc=sym(b,start),result=execute(b.elf,{debugEntry:pc});assert.ok(result.paused);
 try{assert.equal(result.vm.read_pc(),pc);const out=fn(result.vm,b);finish(result.vm,result.output);
  return {...out,elfSHA256:sha(b.elf)};
 }finally{result.vm.free();}
}
export async function observeAsm(s,fn,start="_start"){
 const b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);
 return {...await observe(b,fn,start),sourceSHA256:sha(s)};
}
export async function observeProject(files,fn){
 const b=await objectProject(files);assert.deepEqual(b.files,files);
 return {...await observe(b,fn),fileSHA256:Object.fromEntries(Object.entries(files).map(([n,s])=>[n,sha(s)])),objectSHA256:Object.fromEntries(Object.entries(b.objects).map(([n,s])=>[n,sha(s)]))};
}
export function trace(vm,b,end,visit,limit=1500){
 const e=readElf(b.elf);let n=0;
 while(vm.read_pc()!==end&&n++<limit){const pc=vm.read_pc();
  const word=e.view.getUint32(e.offset(Number(pc)),true);assert.equal(word&3,3,"selected legacy non-compressed linked instruction");
  visit(pc,word);vm.run_cycles(1);
 }
 assert.equal(vm.read_pc(),end);
}
export function actualLoad(vm,word){
 if((word&127)!==3)return null;
 const offset=BigInt.asIntN(12,BigInt(word>>>20)),base=r(vm,(word>>>15)&31),width=1<<((word>>>12)&3);
 return {address:u(base+offset),width};
}
export function assertFunctionObjects(b,names){
 const c=Object.keys(b.objects).find(n=>n!=="start.o");assert.ok(c);assert.equal(Object.keys(b.objects).length,2);
 const start=readElf(b.objects["start.o"]),other=readElf(b.objects[c]);
 for(const name of names){assert.equal(start.symbols.get(name).section,0);assert.ok(other.symbols.get(name).section);assert.ok(readElf(b.elf).symbols.get(name).section);}
}
export function exactProjectTrace(vm,b,{names,args,results,weighted=false}){
 assertFunctionObjects(b,names);
 const startSP=r(vm,"sp"),end=sym(b,"inspect_result"),entries=new Map(names.map(name=>[sym(b,name),name]));
 assert.equal(startSP%16n,0n);
 const frames=[],calls=[],returns=[],instructions=[],loads=[];
 const A=weighted?sym(b,"values"):null;
 if(A!==null)memory(vm,A,packed(args));
 const expectedCallNames=names;let previousPC=null,previousWord=null;
 trace(vm,b,end,(pc,word)=>{
  if(frames.length&&pc===frames.at(-1).ra){
   const top=frames.pop();regs(vm,{sp:top.sp,...top.saved});
   const isOuter=frames.length===0;if(isOuter){const i=returns.filter(v=>v.outer).length;assert.equal(r(vm,"a0"),u(results[i]));}
   returns.push({name:top.name,pc:pc.toString(16),sp:r(vm,"sp").toString(16),returnValue:r(vm,"a0").toString(),outer:isOuter});
  }
  if(entries.has(pc)){
   const name=entries.get(pc),ra=r(vm,"ra"),sp=r(vm,"sp"),isOuter=frames.length===0;assert.equal(sp%16n,0n);
   if(isOuter){
    const i=calls.filter(v=>v.outer).length;assert.equal(name,expectedCallNames[i]);assert.equal(sp,startSP);
    const expectedArgs=weighted?[A]:names.length===2?(i===0?args:[args[0]]):args;
    for(const [j,v] of expectedArgs.entries())regs(vm,{["a"+j]:v});
    // Link identity comes from the actual executed JAL or JALR, not
    // invented C source mapping or assumptions about CALL expansion.
    assert.ok(previousPC!==null);assert.ok([0x6f,0x67].includes(previousWord&127));assert.equal((previousWord>>>7)&31,1);assert.equal(ra,previousPC+4n);
   }
   frames.push({name,ra,sp,saved:saved(vm)});
   calls.push({name,pc:pc.toString(16),ra:ra.toString(16),sp:sp.toString(16),outer:isOuter,args:[r(vm,"a0"),r(vm,"a1"),r(vm,"a2")].map(String)});
  }
  if(frames.length){
   instructions.push([pc.toString(16),word.toString(16).padStart(8,"0")]);
   const load=actualLoad(vm,word);
   if(A!==null&&load&&load.address>=A&&load.address<A+24n){
    assert.equal(load.width,8);assert.equal((load.address-A)%8n,0n);
    loads.push({pc:pc.toString(16),address:load.address.toString(16),offset:Number(load.address-A),width:load.width});
   }
  }
  previousPC=pc;previousWord=word;
 });
 assert.equal(frames.length,0);assert.deepEqual(calls.filter(v=>v.outer).map(v=>v.name),expectedCallNames);
 assert.deepEqual(returns.filter(v=>v.outer).map(v=>v.name),expectedCallNames);regs(vm,{sp:startSP,s1:results[0]});
 if(names.length===2)regs(vm,{s2:args[0],s3:args[1],s4:results[1]});
 if(A!==null)memory(vm,A,packed(args));
 return {calls,returns,instructions,loads,base:A?.toString(16),result:results.map(String),sp:startSP.toString(16)};
}
// A narrow authored manifest/file identity test only, not the still-gated
// browser export/import project experience.
export async function authoredRoundTrip(n,name){
 const {mkdtemp,writeFile,rm}=await import("node:fs/promises");
 const {tmpdir}=await import("node:os");const {join}=await import("node:path");
 const f=await config(n,name),inputs=f.worked.slice(0,f.inputs.length),out=[];
 for(const repair of [false,true]){
  const files=await project(n,name,f,inputs,repair);assert.deepEqual(Object.keys(files),f.exportFiles);assert.equal(f.entry,"start.s");
  const path=await mkdtemp(join(tmpdir(),"secondary-project-export-"));
  try{
   const manifest=Object.fromEntries(Object.entries(files).map(([n,s])=>[n,sha(s)]));
   for(const file of f.exportFiles)await writeFile(join(path,file),files[file]);
   await writeFile(join(path,"manifest.json"),JSON.stringify(manifest));
   const readManifest=JSON.parse(await readFile(join(path,"manifest.json"),"utf8"));
   const imported=Object.fromEntries(await Promise.all(Object.keys(readManifest).map(async n=>[n,await readFile(join(path,n),"utf8")])));
   assert.deepEqual(imported,files);
   assert.deepEqual(Object.fromEntries(Object.entries(imported).map(([n,s])=>[n,sha(s)])),manifest);
   out.push({repair,manifest});
  }finally{await rm(path,{recursive:true,force:true});}
 }
 return out;
}
