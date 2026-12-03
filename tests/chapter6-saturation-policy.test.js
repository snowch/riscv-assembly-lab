// Copyright © 2026 Christopher Snow
// Actual test-side pinned GNU/TinyCC multi-object build and bounded call trace.
// The only intentionally wrong activity is defined unsigned arithmetic wrap.
import assert from "node:assert/strict";
import {test} from "node:test";
import {execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {registerIndex} from "../site/course/model.js";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {regs,step,u} from "./fixtures/chapter6-runtime.js";
import {files,folderSource,buildProject,symbol,instruction,hash} from "./fixtures/chapter6-project.js";
const folder="followup-objectives/saturation-policy";
const manifest=JSON.parse(await folderSource(folder,"cases.json"));
const worked=await files(folder,manifest.exportFiles);
const fault={...worked,"policy.c":await folderSource(folder,"policy-exercise.c")};
const r=(vm,name)=>vm.read_register(registerIndex(name));
const savedNames=Array.from({length:12},(_,i)=>"s"+i);
const saved=vm=>Object.fromEntries(savedNames.map(name=>[name,r(vm,name)]));
const decimal=v=>u(v).toString();
const hex=v=>"0x"+u(v).toString(16).padStart(16,"0");
function edit(project,inputs){
 const replacements=new Map(manifest.sourceEdits["start.s"].map((line,i)=>[line,line.slice(0,line.lastIndexOf(",")+1)+inputs[i]]));
 let found=0;
 const source=project["start.s"].split("\n").map(line=>{
  const replacement=replacements.get(line.trim());if(replacement===undefined)return line;
  found++;return line.match(/^\s*/)[0]+replacement;
 }).join("\n");
 assert.equal(found,inputs.length);
 return {...project,"start.s":source};
}
async function actual(project,inputs,expected,label){
 assert.deepEqual(Object.keys(project),manifest.exportFiles);
 const built=await buildProject(project),elf=readElf(built.elf);
 assert.deepEqual(Object.keys(built.objects),["start.o","policy.o"]);
 assert.deepEqual(built.manifest.files,Object.fromEntries(Object.entries(project).map(([name,source])=>[name,hash(source)])));
 for(const name of ["sat_add","sat_inc"]){
  assert.equal(readElf(built.objects["start.o"]).symbols.get(name).section,0);
  assert.ok(readElf(built.objects["policy.o"]).symbols.get(name).section);
  assert.ok(elf.symbols.get(name).section);
 }
 const entry=symbol(built,"_start"),end=symbol(built,"inspect_result"),
  functions=new Map([["sat_add",symbol(built,"sat_add")],["sat_inc",symbol(built,"sat_inc")]].map(([name,address])=>[address,name]));
 const run=execute(built.elf,{debugEntry:entry});assert.ok(run.paused);const vm=run.vm;
 try{
  const sp=r(vm,"sp"),frames=[],calls=[],returns=[],outerNames=["sat_add","sat_inc"];
  assert.equal(sp%16n,0n);
  let outer=0,previousPC=null,previousWord=null,steps=0;
  while(vm.read_pc()!==end&&steps++<512){
   const pc=vm.read_pc();
   if(frames.length&&pc===frames.at(-1).ra){
    const frame=frames.pop();
    regs(vm,{a0:frame.expected,sp:frame.sp,...frame.saved});
    returns.push({name:frame.name,outer:frame.outer,pc:hex(pc),a0:decimal(r(vm,"a0")),sp:hex(r(vm,"sp"))});
   }
   if(functions.has(pc)){
    const name=functions.get(pc),isOuter=frames.length===0;
    if(isOuter){
     assert.equal(name,outerNames[outer]);
     regs(vm,outer===0?{a0:inputs[0],a1:inputs[1],sp}:{a0:inputs[0],sp});
    }else{
     assert.equal(name,"sat_add");
     assert.equal(frames.at(-1).name,"sat_inc");
     regs(vm,{a0:inputs[0],a1:1});
    }
    const ra=r(vm,"ra"),currentSp=r(vm,"sp");
    assert.equal(currentSp%16n,0n);
    // Verify actual call encoding and observed linked return PC; no fixed C-line mapping.
    assert.ok(previousPC!==null&&[0x6f,0x67].includes(previousWord&127));
    assert.equal((previousWord>>>7)&31,1);assert.equal(ra,previousPC+4n);
    const expectedResult=isOuter?expected[outer++]:expected[1];
    frames.push({name,outer:isOuter,ra,sp:currentSp,saved:saved(vm),expected:expectedResult});
    calls.push({name,outer:isOuter,pc:hex(pc),ra:hex(ra),sp:hex(currentSp),a0:decimal(r(vm,"a0")),a1:decimal(r(vm,"a1"))});
   }
   previousPC=pc;previousWord=instruction(built.elf,pc);step(vm);
  }
  assert.equal(vm.read_pc(),end);assert.equal(frames.length,0);assert.equal(outer,2);
  assert.deepEqual(returns.filter(row=>row.outer).map(row=>row.name),outerNames);
  assert.notEqual(calls.filter(row=>row.outer)[0].ra,calls.filter(row=>row.outer)[1].ra);
  regs(vm,{s1:expected[0],s2:inputs[0],s3:inputs[1],s4:expected[1],sp});
  let output=run.output;
  for(let i=0;i<1200&&!output.includes("\n__COURSE_DONE__");i++){
   vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);
  }
  assert.match(output.replaceAll("\r",""),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  assert.doesNotMatch(output,/usertrap\(\)/);
  console.log("SATURATION_ACTUAL",JSON.stringify({label,inputs,expected,calls,returns,steps,files:built.manifest.files,objects:built.manifest.objects,elf:built.manifest.elf}));
  return built;
 }finally{vm.free();}
}
test("6.7 saturation policy actual two-file starter and eight prescribed cases",async()=>{
 for(const row of [manifest.worked,...manifest.cases]){
  const inputs=row.slice(0,2),expected=row.slice(2);
  await actual(edit(worked,inputs),inputs,expected,"worked");
 }
});
test("6.7 separate defined-wrap arithmetic exercise and repair, exact test-side file replay",async()=>{
 for(const row of manifest.discriminatingRepairCases){
  const wrong=edit(fault,row.inputs);
  await actual(wrong,row.inputs,row.wrong,"defined wrap");
  const repaired={...wrong,"policy.c":worked["policy.c"]};
  assert.equal(repaired["start.s"],wrong["start.s"]);
  // Exact test-side files and hash manifest, not a claim of browser ZIP support.
  const directory=await mkdtemp(join(tmpdir(),"chapter6-policy-replay-"));
  try{
   const hashes=Object.fromEntries(Object.entries(repaired).map(([name,source])=>[name,hash(source)]));
   for(const [name,source] of Object.entries(repaired))await writeFile(join(directory,name),source);
   await writeFile(join(directory,"manifest.json"),JSON.stringify(hashes));
   const saved=JSON.parse(await readFile(join(directory,"manifest.json"),"utf8")),imported={};
   for(const [name,expected] of Object.entries(saved)){
    const source=await readFile(join(directory,name),"utf8");assert.equal(hash(source),expected);imported[name]=source;
   }
   assert.deepEqual(imported,repaired);
   await actual(imported,row.inputs,row.repaired,"repaired exact source file replay");
  }finally{await rm(directory,{recursive:true,force:true});}
 }
});
