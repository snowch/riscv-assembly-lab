// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {createHash} from "node:crypto";
import {build,execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {registerIndex} from "../site/course/model.js";
import {observedBytes} from "../site/course/debugging.js";
import {source,manifest,u,pack32,arrayEdit,unsignedCases,halvingEdit,signedFaultExpected,utf8Edit} from "./fixtures/iv-coverage-cases.js";
const sha=x=>createHash("sha256").update(x).digest("hex");
const reg=(vm,n)=>vm.read_register(registerIndex(n));
const regs=(vm,m)=>{for(const [n,x] of Object.entries(m))assert.equal(reg(vm,n),u(x),n);};
const sym=(b,n)=>BigInt(readElf(b.elf).symbols.get(n).value);
const memory=(vm,a,w)=>assert.deepEqual(observedBytes(vm,a,w.length),w);
function finish(vm,output) {
 for(let i=0;i<1200;i++){
  if(output.replaceAll("\r","").includes("workbench; echo __COURSE_DONE__\n__COURSE_DONE__")){assert.doesNotMatch(output,/usertrap\(\)/);return;}
  vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);
 }
 assert.fail("actual process did not finish normally");
}
async function observe(s,start,fn,complete=true){
 const b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);
 const at=sym(b,start),res=execute(b.elf,{debugEntry:at});assert.ok(res.paused);
 try{assert.equal(res.vm.read_pc(),at);const out=fn(res.vm,b);
  if(complete)finish(res.vm,res.output);
  return {...out,sourceSHA256:sha(s),elfSHA256:sha(b.elf)};
 }finally{res.vm.free();}
}
function trace(vm,end,visit,limit=600){
 let n=0;
 while(vm.read_pc()!==end&&n++<limit){visit(vm.read_pc());vm.run_cycles(1);}
 assert.equal(vm.read_pc(),end);
}
async function arrayRun(s,c,selectedBad=false,sumBad=false){
 const expected=selectedBad||sumBad?signedFaultExpected(c,selectedBad,sumBad):c.expected;
 const p=arrayEdit(s,c);
 return observe(p,"_start",(vm,b)=>{
  const A=sym(b,"samples"),select=sym(b,"inspect_index"),sample=sym(b,"inspect_sample"),end=sym(b,"inspect_result"),E=readElf(b.elf);
  const loads=[];let selected=0,summed=0,n=Number(c.n),i=Number(c.index);
  trace(vm,end,pc=>{
   const inst=E.view.getUint32(E.offset(Number(pc)),true);
   if((inst&127)===3){assert.ok(pc===select||pc===sample,"no unaccounted load");
    const address=reg(vm,"t5"),funct=(inst>>>12)&7;loads.push([pc.toString(16),address.toString(16),funct]);
    if(pc===select){assert.equal(i<n,true);assert.equal(address,A+BigInt(i)*4n);assert.equal(funct,selectedBad?2:6);selected++;}
    else{assert.equal(address,A+BigInt(summed)*4n);assert.equal(funct,sumBad?2:6);summed++;}
   }
   assert.notEqual(inst&127,0x23,"source memory unchanged; no store");
  });
  assert.equal(selected,i<n?1:0);assert.equal(summed,n);
  assert.equal(loads.length,n+selected);regs(vm,{t0:A,t1:n,t2:i,s1:expected[0],s2:expected[1],t3:expected[2],t4:expected[3]});
  memory(vm,A,pack32(c.words));
  return {n,i,selectedBad,sumBad,expected,loads,base:A.toString(16),end:end.toString(16),selected,summed};
 });
}
test("4.5 widened unsigned array actual selected LWU and count stride, independent faults and repair",async()=>{
 const s=await source(4,"followup-objectives/widened-unsigned-array"),bad=await source(4,"followup-objectives/widened-unsigned-array-exercise");
 assert.equal(bad,s.replace("lwu s1","lw s1").replace("lwu t6","lw t6"));
 for(const c of await unsignedCases())console.log("WIDENED_OK",JSON.stringify(await arrayRun(s,c)));
 // Worked top-bit selected read and widened aggregate: test each wrong instruction independently and together, then actual repair.
 for(const c of (await unsignedCases()).filter(x=>["2147483648","4294967295"].includes(x.expected[0]))){
  for(const [a,v] of [[true,false],[false,true],[true,true]]){
   const program=a&&v?bad:a?s.replace("lwu s1","lw s1"):s.replace("lwu t6","lw t6");
   const row=await arrayRun(program,c,a,v);
   if(a)assert.notEqual(u(row.expected[0]),u(c.expected[0]));
   if(v)assert.notEqual(u(row.expected[3]),u(c.expected[3]));
   console.log("WIDENED_WRONG",JSON.stringify(row));
  }
  console.log("WIDENED_REPAIRED",JSON.stringify(await arrayRun(bad.replace("lw s1","lwu s1").replace("lw t6","lwu t6"),c)));
 }
});
async function halfRun(s,value,count,expected,bad=false){
 const p=halvingEdit(s,value,count);
 return observe(p,"loop",(vm,b)=>{
  const L=sym(b,"loop"),end=sym(b,"inspect_result"),shift=L+(bad?4n:8n);let shifts=0,branches=[],body=[];
  let pc=L,n=0;regs(vm,{t0:value,t1:count,t2:0});
  while(pc!==end&&n++<500){
   if(pc===shift){const value=reg(vm,"t0"),remaining=reg(vm,"t1");body.push([value.toString(),remaining.toString()]);shifts++;}
   if(pc===L||(!bad&&pc===L+4n)){
    vm.run_cycles(1);const next=vm.read_pc();branches.push([pc.toString(16),next.toString(16),next===end?"taken":"fall-through"]);
   }else vm.run_cycles(1);
   pc=vm.read_pc();
  }
  assert.equal(pc,end);assert.equal(shifts,Number(expected[2]));if(!bad)assert.ok(shifts<=64);
  regs(vm,{t0:expected[0],t1:expected[1],t2:expected[2]});
  if(!bad)for(const [v,c] of body){assert.notEqual(v,"0");assert.notEqual(c,"0");}
  return {value,count,bad,expected,shifts,branches,body,end:end.toString(16)};
 });
}
test("2.11 unsigned early-zero actual limited shifts, finite wrong/recovery, huge wrong step only",async()=>{
 const f=await manifest(2,"early-zero-halving"),s=await source(2,"followup-objectives/early-zero-halving"),bad=await source(2,"followup-objectives/early-zero-halving-exercise");
 assert.equal(bad,s.replace("    beqz t0,inspect_result\n",""));
 for(const [v,c,...e] of [f.worked,...f.cases])console.log("EARLY_ZERO_OK",JSON.stringify(await halfRun(s,v,c,e)));
 for(const wrong of f.faults){
  const row=await halfRun(bad,...wrong.inputs,wrong.wrongResults,true);console.log("EARLY_ZERO_WRONG",JSON.stringify(row));
  const correct=f.cases.find(x=>x[0]===wrong.inputs[0]&&x[1]===wrong.inputs[1]);
  console.log("EARLY_ZERO_REPAIR",JSON.stringify(await halfRun(s,correct[0],correct[1],correct.slice(2))));
 }
 const [v,c]=f.wrongHuge.inputs;
 const row=await observe(halvingEdit(bad,v,c),"loop",(vm,b)=>{
  const L=sym(b,"loop"),end=sym(b,"inspect_result");
  regs(vm,{t0:0,t1:c,t2:0});vm.run_cycles(1);const next=vm.read_pc();
  assert.equal(next,L+4n);assert.notEqual(next,end);
  regs(vm,{t0:0,t1:c,t2:0});
  return {value:v,count:c,actualPC:L.toString(16),actualNextPC:next.toString(16),linkedExitPC:end.toString(16),path:"fall-through",manualOnly:true,shiftsExecuted:0};
 },false);
 console.log("EARLY_ZERO_WRONG_HUGE_STEP_ONLY",JSON.stringify(row));
});
test("4.7 actual UTF-8 source byte count and exact destination/guard writes",async()=>{
 const s=utf8Edit(await source(4,"bounded-strings"));
 console.log("UTF8_BYTES",JSON.stringify(await observe(s,"_start",(vm,b)=>{
  const A=sym(b,"source"),D=sym(b,"dest"),E=readElf(b.elf),end=sym(b,"inspect_result"),writes=[];
  trace(vm,end,pc=>{if((E.view.getUint32(E.offset(Number(pc)),true)&127)===0x23){writes.push(reg(vm,"a3").toString(16));}});
  assert.deepEqual(writes,[D,D+1n,D+2n].map(x=>x.toString(16)));regs(vm,{t4:2,t6:0});memory(vm,A,[195,169,0,4,5,6,7,8]);memory(vm,D,[195,169,0,170,170,170,170,170]);memory(vm,sym(b,"guard"),[204]);
  return {source:[195,169,0,4,5,6,7,8],destination:[195,169,0,170,170,170,170,170],writes,length:2,status:0};
 })));
});
