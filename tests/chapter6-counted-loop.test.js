// Copyright © 2026 Christopher Snow
// Test-side actual pinned multi-object execution and linked PC traces; no learner UI.
import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtemp,rm,writeFile,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {registerIndex} from "../site/course/model.js";
import {regs,step} from "./fixtures/chapter6-runtime.js";
import {files,folderSource,buildProject,symbol,instruction,hash,defaultScript} from "./fixtures/chapter6-project.js";
import {countedLoop,countedSum} from "./fixtures/chapter6-cases.js";
const folder="mixed-project-repair/counted-loop";
const withInputs=(p,a,b)=>({...p,"start.s":p["start.s"].replace("li a0,4","li a0,"+a).replace("li a1,3","li a1,"+b)});
const r=(vm,name)=>vm.read_register(registerIndex(name));
const hex=v=>"0x"+v.toString(16);
function offsetB(word){
 const raw=((word>>>31)<<12)|(((word>>>7)&1)<<11)|(((word>>>25)&63)<<5)|(((word>>>8)&15)<<1);
 return BigInt.asIntN(13,BigInt(raw));
}
async function actual(project,a,b,expected,bodyCount=null,label=""){
 const built=await buildProject(project),elf=readElf(built.elf),start=symbol(built,"_start"),entry=symbol(built,"counted_total"),end=symbol(built,"inspect_result");
 const functionEnd=entry+BigInt(elf.symbols.get("counted_total").size);
 assert.deepEqual(Object.keys(built.objects),["start.o","counted.o"]);
 assert.deepEqual(built.manifest.files,Object.fromEntries(Object.entries(project).map(([n,text])=>[n,hash(text)])));
 assert.equal(readElf(built.objects["start.o"]).symbols.get("counted_total").section,0);
 assert.ok(readElf(built.objects["counted.o"]).symbols.get("counted_total").section);
 const run=execute(built.elf,{debugEntry:start});assert.ok(run.paused);const vm=run.vm;
 try {
  const stack=r(vm,"sp"),groups=new Map(),returnEdges=[],backward=new Map(),fromEntry=[];
  let entered=0,ret=null,steps=0;
  for(;vm.read_pc()!==end&&steps<30000;steps++){
   const pc=vm.read_pc(),inFunction=pc>=entry&&pc<functionEnd;
   if(pc===entry){regs(vm,{a0:a,a1:b});assert.equal(r(vm,"sp")%16n,0n);ret=r(vm,"ra");entered++;}
   const word=instruction(built.elf,pc);step(vm);const next=vm.read_pc();
   if(inFunction&&next===ret){regs(vm,{a0:expected,sp:stack});returnEdges.push({pc:hex(pc),word:hex(word),next:hex(next)});}
   if(inFunction&&(word&127)===0x63){
    const target=pc+offsetB(word),fall=pc+4n;assert.ok(next===target||next===fall);
    const group=groups.get(pc)??{pc:hex(pc),word:hex(word),target:hex(target),fallthrough:hex(fall),taken:0,notTaken:0};
    group[next===target?"taken":"notTaken"]++;groups.set(pc,group);
   }
   if(inFunction&&next<pc&&next>=entry){
    const key=hex(pc)+" → "+hex(next),row=backward.get(key)??{pc:hex(pc),word:hex(word),next:hex(next),count:0};
    row.count++;backward.set(key,row);
   }
   if(fromEntry.length<32&&inFunction)fromEntry.push({pc:hex(pc),word:hex(word),next:hex(next)});
  }
  assert.equal(vm.read_pc(),end);assert.ok(steps<30000);assert.equal(entered,1);assert.equal(returnEdges.length,1);regs(vm,{s1:expected,sp:stack});
  if(bodyCount!==null){
   // Count actual linked branch execution, not C-line visits or fixed loop registers.
   assert.equal(groups.size,1,"pinned compiler changed linked condition form: requalify");
   const condition=[...groups.values()][0];assert.equal(condition.taken+condition.notTaken,bodyCount+1);
   assert.deepEqual([condition.taken,condition.notTaken].sort((x,y)=>x-y),[1,bodyCount].sort((x,y)=>x-y));
   if(bodyCount>0)assert.ok([...backward.values()].some(x=>x.count===bodyCount),"actual backward path to test not captured");
   else assert.equal(backward.size,0);
  }
  let output=run.output;for(let i=0;i<1200&&!output.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);}
  assert.match(output.replaceAll("\r",""),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(output,/usertrap\(\)/);
  // Immutable exact linked/build identity and raw actual edge observations.
  console.log("COUNTED_LOOP",JSON.stringify({label,a,b,result:expected,files:built.manifest.files,objects:built.manifest.objects,elf:built.manifest.elf,entry:hex(entry),returnEdges,conditions:[...groups.values()],backward:[...backward.values()],steps,first32FunctionSteps:fromEntry}));
 }finally{vm.free();}
}
test("6.7 compiled C loop exact starter, incorrect <= and repair with actual test/backward/return PCs",async()=>{
 const p=await files(folder,["start.s","counted.c"]),fault=p["counted.c"].replace("i < a","i <= a");
 assert.notEqual(fault,p["counted.c"]);const repair=fault.replace("i <= a","i < a");assert.equal(repair,p["counted.c"]);
 await actual(p,4,3,12,4,"exact starter");
 await actual({...p,"counted.c":fault},4,3,15,5,"edited <= ");
 for(const [a,b,worked,incorrect,repaired] of countedLoop){
  const project=withInputs(p,a,b);
  await actual(project,a,b,worked,a,"worked");
  await actual({...project,"counted.c":fault},a,b,incorrect,a+1,"incorrect");
  await actual({...project,"counted.c":repair},a,b,repaired,a,"repaired");
 }
});
test("6.7 separate authored inclusive-sum faulty and corrected drafts, unused argument and bounds",async()=>{
 const p=await files(folder,["start.s","counted.c"]),fault=await folderSource(folder,"counted-exercise.c"),fixed=await folderSource(folder,"counted-reference.c");
 await actual({...p,"counted.c":fault},4,3,6,null,"exact exercise");
 await actual({...p,"counted.c":fixed},4,3,10,null,"exact reference");
 for(const [a,expected,incorrect] of countedSum){
  const project=withInputs(p,a,0);
  await actual({...project,"counted.c":fault},a,0,incorrect,null,"faulty inclusive");
  await actual({...project,"counted.c":fixed},a,0,expected,null,"repaired inclusive");
 }
 const different=withInputs(p,5,7);await actual({...different,"counted.c":fixed},5,7,15,null,"unused amount");
});

test("6.7 secondary project exact source/script/options test export and rebuilt result",async()=>{
 const p=withInputs(await files(folder,["start.s","counted.c"]),5,2),original=await buildProject(p),directory=await mkdtemp(join(tmpdir(),"riscv6-counted-replay-"));
 try{
  for(const [name,text] of Object.entries(p))await writeFile(join(directory,name),text);
  await writeFile(join(directory,"user.ld"),defaultScript);
  await writeFile(join(directory,"manifest.json"),JSON.stringify({hashes:original.manifest,commands:original.commands}));
  const record=JSON.parse(await readFile(join(directory,"manifest.json"),"utf8")),imported={};
  for(const [name,expected] of Object.entries(record.hashes.files)){const text=await readFile(join(directory,name),"utf8");assert.equal(hash(text),expected);imported[name]=text;}
  const script=await readFile(join(directory,record.hashes.scriptName),"utf8");assert.equal(hash(script),record.hashes.scriptHash);
  const replay=await buildProject(imported,{script,relax:record.hashes.relax,assemblerRelax:record.hashes.assemblerRelax});
  assert.deepEqual(replay.commands,record.commands);assert.deepEqual(replay.manifest,record.hashes);
  await actual(imported,5,2,10,5,"test-side exact source replay");
 }finally{await rm(directory,{recursive:true,force:true});}
});
