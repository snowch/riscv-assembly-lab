// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {file,config,project,restore,observeAsm,observeProject,r,regs,sym,memory,bytes64,trace,linePC,u,exactProjectTrace} from "./fixtures/secondary-projects-runtime.js";
const combineInputs=(s,a,b)=>s.replace("li a0,7","li a0,"+a).replace("li a1,5","li a1,"+b);
async function combineTrace(s,a,b,expected,fa,fb){
 const p=combineInputs(s,a,b);
 return observeAsm(p,(vm,built)=>{
  const S=r(vm,"sp"),F=sym(built,"combine"),D=sym(built,"double_value"),E=sym(built,"inspect_result"),outer=linePC(built,p,"mv s1,a0"),inner=linePC(built,p,fa?"add a0,a0,t0":"add a0,a0,s0"),saveLine=linePC(built,p,fa?"mv t0,a0":"mv s0,a0");
  assert.equal(S%16n,0n);let events=[],savedBytes=null;
  trace(vm,built,E,pc=>{
   if(pc===F){regs(vm,{sp:S,ra:outer,a0:a,a1:b,s0:77});events.push(["combine_entry",pc.toString(16)]);}
   if(pc===saveLine){regs(vm,{sp:S-16n,s0:77,ra:outer});memory(vm,S-16n,bytes64(77));memory(vm,S-8n,bytes64(outer));savedBytes=[...bytes64(77),...bytes64(outer)];events.push(["saved_frame",pc.toString(16)]);}
   if(pc===D){regs(vm,{sp:S-16n,a0:b,ra:inner,s0:fa?77:a});memory(vm,S-16n,bytes64(77));memory(vm,S-8n,bytes64(outer));events.push(["double_entry",pc.toString(16)]);}
   if(pc===inner){regs(vm,{sp:S-16n,a0:2n*BigInt(b),t0:99,a1:0,s0:fa?77:a,ra:inner});memory(vm,S-16n,bytes64(77));memory(vm,S-8n,bytes64(outer));events.push(["double_return",pc.toString(16)]);}
   if(pc===outer){regs(vm,{sp:S,ra:outer,a0:expected,s0:fb&&!fa?a:77,t0:99,a1:0});events.push(["combine_return",pc.toString(16)]);}
  });
  assert.deepEqual(events.map(x=>x[0]),["combine_entry","saved_frame","double_entry","double_return","combine_return"]);
  regs(vm,{s1:expected,s0:fb&&!fa?a:77,s2:S,s3:0,sp:S});
  return {a:String(a),b:String(b),faultA:fa,faultB:fb,events,savedBytes,historicalAfterDeallocation:true,sp:S.toString(16),outer:outer.toString(16),inner:inner.toString(16),s1:String(expected),s0:String(fb&&!fa?a:77),s3:"0"};
 });
}
test("5.4 actual caller/callee saved value, separate and combined faults, repair",async()=>{
 const base=await file(5,"keep-value-across-call.s"),faultA=await file(5,"keep-value-across-call-fault-temp.s"),faultB=await file(5,"keep-value-across-call-fault-restore.s"),both=await file(5,"keep-value-across-call-exercise.s");
 const a=s=>s.replace("mv s0,a0","mv t0,a0").replace("add a0,a0,s0","add a0,a0,t0"),b=s=>s.replace("    ld s0,0(sp)\n","");
 assert.equal(faultA,a(base));assert.equal(faultB,b(base));assert.equal(both,b(a(base)));
 const f=JSON.parse(await file(5,"keep-value-across-call.json"));
 for(const [x,y,z] of [f.worked,...f.cases])console.log("KEEP_OK",JSON.stringify(await combineTrace(base,x,y,z,false,false)));
 for(const [x,y,z] of [f.worked,f.cases[1],f.cases[3]]){
  const t=2n*BigInt(y)+99n;
  console.log("KEEP_FAULT_A",JSON.stringify(await combineTrace(faultA,x,y,t,true,false)));
  console.log("KEEP_FAULT_B",JSON.stringify(await combineTrace(faultB,x,y,z,false,true)));
  console.log("KEEP_BOTH",JSON.stringify(await combineTrace(both,x,y,t,true,true)));
  const restored=both.replace("mv t0,a0","mv s0,a0").replace("add a0,a0,t0","add a0,a0,s0").replace("    ld ra,8(sp)","    ld s0,0(sp)\n    ld ra,8(sp)");
  assert.equal(restored,base);console.log("KEEP_REPAIR",JSON.stringify(await combineTrace(restored,x,y,z,false,false)));
 }
});
const faultValue=(name,inputs)=>{
 const [a,b,c]=inputs.map(BigInt);
 return name==="clamp"?a<b?c:a>c?c:a:name==="affine"?u(a*b+2n):name==="weighted"?u(a+5n*b):a;
};
for(const name of ["clamp","affine","weighted","narrow"])test("actual pinned two-object "+name+" semantics, ABI and edited cases",async()=>{
 const f=await config(5,name),rows=[f.worked,...f.cases];
 const run=async(files,inputs,result,bad=false)=>observeProject(files,(vm,b)=>{
  const out=exactProjectTrace(vm,b,{names:[name],args:inputs,results:[result],weighted:name==="weighted"});
  if(name==="weighted"){
   const offsets=[...new Set(out.loads.map(x=>x.offset))].sort((a,b)=>a-b);
   assert.deepEqual(offsets,bad?[0,8]:[0,8,16]);assert.ok(out.loads.length>=offsets.length);
  }
  assert.ok(out.instructions.length>0,"actual compiled PCs/words observed");
  return {name,inputs,bad,...out};
 });
 for(const row of rows){const inputs=row.slice(0,-1),value=row.at(-1),files=await project(5,name,f,inputs);
  console.log("SECONDARY_OK",JSON.stringify(await run(files,inputs,value)));
 }
 // Two discriminating independent inputs per function; wrong/result repair use
 // identical actual caller and complete separately edited C file.
 for(const row of rows.filter(row=>u(row.at(-1))!==u(faultValue(name,row.slice(0,-1)))).slice(0,2)){
  const inputs=row.slice(0,-1),value=row.at(-1),wrong=await project(5,name,f,inputs,true),wrongValue=faultValue(name,inputs);
  console.log("SECONDARY_WRONG",JSON.stringify(await run(wrong,inputs,String(wrongValue),true)));
  const repaired=await restore(wrong,5,name,f);assert.equal(repaired["start.s"],wrong["start.s"]);
  console.log("SECONDARY_REPAIR",JSON.stringify(await run(repaired,inputs,value)));
 }
});
test("additional exact declared top-bit discriminating repair cases",async()=>{
 for(const name of ["affine","weighted","narrow"]){
  const f=await config(5,name);
  for(const c of f.discriminatingRepairCases){
   const wrong=await project(5,name,f,c.inputs,true);
   const observed=await observeProject(wrong,(vm,b)=>exactProjectTrace(vm,b,{names:[name],args:c.inputs,results:c.wrong,weighted:name==="weighted"}));
   assert.notEqual(u(c.wrong[0]),u(c.repaired[0]));console.log("SECONDARY_BOUNDARY_WRONG",JSON.stringify({name,inputs:c.inputs,...observed}));
   const fixed=await restore(wrong,5,name,f);
   console.log("SECONDARY_BOUNDARY_REPAIR",JSON.stringify({name,inputs:c.inputs,...await observeProject(fixed,(vm,b)=>exactProjectTrace(vm,b,{names:[name],args:c.inputs,results:c.repaired,weighted:name==="weighted"}))}));
  }
 }
});
test("authored V two-file manifest round-trip (technical file identity, not browser export)",async()=>{
 const {authoredRoundTrip}=await import("./fixtures/secondary-projects-runtime.js");
 for(const name of ["clamp","affine","weighted","narrow"])console.log("AUTHORED_EXPORT",JSON.stringify({name,drafts:await authoredRoundTrip(5,name)}));
});
