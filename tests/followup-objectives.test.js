// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {build,execute} from "../tools/course-runner.js";
import {linkedInstruction} from "../site/course/debugging.js";
import {registerIndex} from "../site/course/model.js";
import {decodeBranch} from "../site/course/branch-observation.js";
import {createObjectiveBranchTrace} from "../site/course/objective-followup.js";
const root=new URL("../content/chapter-2/followup-objectives/",import.meta.url);
const manifest=JSON.parse(await readFile(new URL("manifest.json",root),"utf8"));
const lesson=JSON.parse(await readFile(new URL("../content/chapter-2/add-subtract.json",import.meta.url),"utf8"));
const bits=x=>BigInt.asUintN(64,BigInt(x));
function edit(source,registers,values){
 for(let i=0;i<registers.length;i++){
  const expression=new RegExp("^    li "+registers[i]+",[^\\n]+","m");
  assert.match(source,expression);
  source=source.replace(expression,"    li "+registers[i]+","+values[i]);
 }
 return source;
}
function expected(f,values,outputs){
 const out={zero:"0"};
 for(let i=0;i<f.inputs.length;i++)if(!f.results.includes(f.inputs[i]))out[f.inputs[i]]=values[i];
 for(let i=0;i<f.results.length;i++)if(outputs[i]!==undefined&&outputs[i]!=="unobserved")out[f.results[i]]=outputs[i];
 return out;
}
async function actual(source, expectedValues){
 const built=await build(source,lesson);
 assert.equal(built.program,source);
 const result=linkedInstruction(built,"inspect_result");assert.ok(result);
 const {vm,output}=execute(built.elf,{debugEntry:BigInt(result.address)});
 try{
  assert.equal(vm.read_pc(),BigInt(result.address));
  const observed=Object.fromEntries(Object.keys(expectedValues).map(r=>[r,vm.read_register(registerIndex(r))]));
  let serial=output.replaceAll("\r","");
  for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){
   vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);
  }
  assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  return observed;
 }finally{vm.free();}
}
for(const f of manifest.followups)test("complete actual "+f.unit+" "+f.id,async()=>{
 const source=await readFile(new URL(f.sourceFile,root),"utf8");
 for(const c of f.cases){
  const input=c.slice(0,f.inputs.length), output=c.slice(f.inputs.length);
  const exp=expected(f,input,output), result=await actual(edit(source,f.inputs,input),exp);
  for(const [reg,value] of Object.entries(exp))assert.equal(result[reg],bits(value),f.id+" "+input+" "+reg);
  console.log("FOLLOWUP_XV6",JSON.stringify({id:f.id,input,result:Object.fromEntries(Object.entries(result).map(([r,v])=>[r,v.toString()]))}));
 }
 for(const bad of f.faults){
  const c=f.cases.find(c=>c.slice(0,f.inputs.length).every((v,i)=>bits(v)===bits(bad.inputs[i])));assert.ok(c,bad.sourceFile);
  const wrong=await readFile(new URL(bad.sourceFile,root),"utf8");
  const wrongExpected=expected(f,bad.inputs,bad.wrongResults);
  const seen=await actual(edit(wrong,f.inputs,bad.inputs),wrongExpected);
  for(const [reg,value] of Object.entries(wrongExpected))assert.equal(seen[reg],bits(value),bad.sourceFile+" "+reg);
  assert.notEqual(seen.t2,bits(c[f.inputs.length]),bad.sourceFile);
  const repaired=await actual(edit(source,f.inputs,bad.inputs),{t2:c[f.inputs.length]});
  assert.equal(repaired.t2,bits(c[f.inputs.length]),bad.sourceFile+" repaired");
  console.log("FOLLOWUP_NEGATIVE",JSON.stringify({id:f.id,file:bad.sourceFile,actual:seen.t2.toString(),actualRegisters:Object.fromEntries(Object.entries(seen).map(([r,v])=>[r,v.toString()])),repaired:repaired.t2.toString()}));
 }
});

test("all legacy input/result cases survive the explicit approved mappings",async()=>{
 const names=["state-arithmetic","control-memory","products-functions"];
 const old=(await Promise.all(names.map(async n=>JSON.parse(await readFile(new URL("../content/"+n+".json",import.meta.url),"utf8"))))).flat();
 for(const f of manifest.followups){
  const challenge=old.find(x=>x.id===f.legacyObjective)?.challenge;
  assert.ok(challenge,f.legacyObjective);
  for(const oldCase of challenge.cases){
   const fresh=f.cases.find(c=>f.inputs.every((r,i)=>bits(c[i])===bits(oldCase.inputs[r])));
   assert.ok(fresh,f.id+": missing "+oldCase.name);
   let wanted=bits(oldCase.expect.t2);
   if(f.id==="priority-conditions")wanted=2n-wanted;
   assert.equal(bits(fresh[f.inputs.length]),wanted,oldCase.name);
   if(f.id==="countdown-halving")assert.equal(bits(fresh[f.inputs.length+1]),bits(oldCase.expect.t1));
  }
 }
});


// A separate observer contract check using an actual linked conditional word.
// Actual CPU paths are independently exercised by the browser and guest tests.
test("branch follow-up requires adjacent real trace evidence and clears on edit",async()=>{
 const source=await readFile(new URL("priority-conditions.s",root),"utf8");
 const linked=await build(source,lesson);
 const instruction=linked.disassembly.map(ins=>decodeBranch(linked,ins.address)).find(Boolean);
 assert.ok(instruction);
 const view={activity:"priority-conditions",build:linked,state:{registers:{}},paused:true,busy:false,stale:false,badge:"Paused"};
 const observe=createObjectiveBranchTrace();
 const before={...view,pc:instruction.branch,pauseId:1};
 assert.equal(observe(before,true).pending.op,"beq");
 const noTrace={...view,pc:instruction.target,pauseId:2};
 assert.equal(observe(noTrace,true).records.length,0);
 observe({...before,stale:true},true);
 observe(before,true);
 const jumped={...noTrace,pauseId:3,lastStep:{from:instruction.branch,to:instruction.target}};
 assert.equal(observe(jumped,true).records.length,0);
 observe({...before,stale:true},true);
 observe(before,true);
 const actual={...noTrace,lastStep:{from:instruction.branch,to:instruction.target}};
 assert.equal(observe(actual,true).records[0].path,"taken");
 assert.equal(observe(actual,true).records.length,1,"same pause refresh must not duplicate a branch");
 assert.equal(observe({...actual,stale:true},true).records.length,0);
});
