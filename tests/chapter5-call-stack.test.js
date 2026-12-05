// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {build,execute} from "../tools/course-runner.js";
import {registerIndex} from "../site/course/model.js";
import {observedBytes} from "../site/course/debugging.js";
import {src,u,bytes,regs,sym,linePC,memory,step,trace,observe} from "./fixtures/chapter5-runtime.js";
import * as cases from "./fixtures/chapter5-cases.js";
const r=(vm,name)=>vm.read_register(registerIndex(name));
const inputs=(s,a,b)=>s.replace("addi a0, x0, 7","addi a0, x0, "+a).replace("addi a1, x0, 5","addi a1, x0, "+b);
async function leafTrace(p,a,b,sum,sentinel=false){
 await observe(p,"line:jal ra, add_pair",(vm,built)=>{
  const C=vm.read_pc(),R=sym(built,"after_call"),F=sym(built,"add_pair"),S=r(vm,"sp");
  assert.equal(R,C+4n);assert.equal(S%16n,0n);regs(vm,{a0:a,a1:b});
  if(sentinel)regs(vm,{s0:99});
  step(vm);assert.equal(vm.read_pc(),F);regs(vm,{ra:R,sp:S,a0:a,a1:b});
  step(vm);assert.equal(vm.read_pc(),F+4n);regs(vm,{ra:R,sp:S,a0:sum});
  step(vm);assert.equal(vm.read_pc(),R);regs(vm,{ra:R,sp:S,a0:sum});
  step(vm);regs(vm,{t2:sum,sp:S});
  if(sentinel){step(vm);regs(vm,{t3:99,s0:99});}
  assert.equal(vm.read_pc(),R+(sentinel?8n:4n));
 });
}
test("5.1 actual linked call and leaf return: PC, ra, sp, values",async()=>{
 const s=await src("leaf-call");
 for(const [a,b,sum] of cases.leaf)await leafTrace(inputs(s,a,b),a,b,sum);
});
test("5.2 argument/return and callee-saved sentinel across fresh pairs",async()=>{
 const s=await src("argument-return-convention-sentinel");
 for(const [a,b,sum] of cases.sentinel)await leafTrace(inputs(s,a,b),a,b,sum,true);
});
async function nestedTrace(p,a,b,result,sentinel=false){
 let observedReturn;
 await observe(p,"line:jal ra, add_then_double",(vm,built)=>{
  const C=vm.read_pc(),R=sym(built,"after_call"),F=sym(built,"add_then_double"),I=sym(built,"after_inner"),L=sym(built,"add_pair"),S=r(vm,"sp");
  assert.equal(S%16n,0n);assert.equal(R,C+4n);regs(vm,{a0:a,a1:b});
  step(vm);assert.equal(vm.read_pc(),F);regs(vm,{ra:R,sp:S});step(vm);regs(vm,{ra:R,sp:S-16n});assert.equal(vm.read_pc(),F+4n);
  const prior=observedBytes(vm,S-8n,8);assert.equal(prior.length,8);
  step(vm);memory(vm,S-8n,bytes(R));regs(vm,{ra:R,sp:S-16n});assert.equal(vm.read_pc(),F+8n);
  step(vm);assert.equal(vm.read_pc(),L);regs(vm,{ra:I,sp:S-16n});memory(vm,S-8n,bytes(R));
  step(vm);regs(vm,{a0:a+b});step(vm);assert.equal(vm.read_pc(),I);regs(vm,{a0:a+b,ra:I});
  step(vm);regs(vm,{a0:result});step(vm);regs(vm,{ra:R});memory(vm,S-8n,bytes(R));
  step(vm);regs(vm,{sp:S,ra:R});step(vm);assert.equal(vm.read_pc(),R);regs(vm,{a0:result,sp:S,ra:R});
  step(vm);regs(vm,{t2:result});if(sentinel){step(vm);regs(vm,{t3:99,s0:99});}
  observedReturn=R;
 });
 return observedReturn;
}
test("5.3 actual nested frame allocation, saved bytes and restore",async()=>{
 await nestedTrace(await src("stack-frame"),7,5,24);
});
test("5.4 actual independent caller addresses and preserved sp/s0",async()=>{
 const s=await src("nested-call-repair-reference"),returns=[];
 for(const [i,[a,b,result]] of cases.nested.entries()){
  const p=inputs(s,a,b).replace("_start:\n","_start:\n    li s0, 99\n"+"    nop\n".repeat(i)).replace("    addi t2, a0, 0\n","    addi t2, a0, 0\n    mv t3, s0\n");
  returns.push(await nestedTrace(p,a,b,result,true));
 }
 assert.equal(new Set(returns).size,cases.nested.length);
});
test("5.4 omitted save actually fails normal caller return; bounded trace",async()=>{
 const p=await src("nested-call-repair"),b=await build(p,{kind:"program",language:"asm"});assert.equal(b.program,p);
 const entry=sym(b,"add_then_double"),R=sym(b,"after_call"),result=execute(b.elf,{debugEntry:entry});assert.ok(result.paused);
 let returned=false,count=0;const vm=result.vm,S=r(vm,"sp");let pcs=[];
 try{
  for(;count<32;count++){const pc=vm.read_pc();pcs.push(pc.toString(16));if(pc===R){returned=r(vm,"sp")===S&&r(vm,"a0")===24n;break;}if(!b.text.some(t=>pc>=BigInt(t.start)&&pc<BigInt(t.end)))break;step(vm);}
  assert.equal(returned,false);console.log("missing-save actual bounded trace:",pcs.join(" "),"final PC",vm.read_pc().toString(16));
 }finally{vm.free();}
});
test("5.5 ninth argument and actual recursive frame bytes, depths, returns and balance",async()=>{
 const s=await src("stack-arguments-recursion");
 for(const [first,ninth,n,sum,fact] of [[7,9,5,16,120],...cases.recursion]){
  const p=s.replace("li a0,7","li a0,"+first).replace("li t0,9","li t0,"+ninth).replace("li a0,5","li a0,"+n);
  await observe(p,"_start",(vm,b)=>{
   const S=r(vm,"sp"),f=sym(b,"factorial"),base=sym(b,"base"),ninthPC=sym(b,"ninth_plus_first"),end=sym(b,"inspect_result"),outerCall=linePC(b,p,"jal ra,factorial"),ninthCall=linePC(b,p,"jal ra,ninth_plus_first"),innerCall=f+20n;
   const frames=[];let depth=0,min=S,saved=0,restored=0,ninthSeen=0,baseSeen=0;
   trace(vm,end,pc=>{
    if(pc===ninthPC){ninthSeen++;regs(vm,{a0:first,sp:S-16n,ra:ninthCall+4n});memory(vm,S-16n,bytes(ninth));}
    if(pc===f){const x=r(vm,"a0");assert.equal(x,BigInt(n-depth));assert.equal(r(vm,"sp"),S-BigInt(depth*16));assert.equal(r(vm,"ra"),depth===0?outerCall+4n:innerCall+4n);if(x>0)depth++;}
    if(pc===f+16n){const sp=r(vm,"sp"),x=r(vm,"a0"),ra=r(vm,"ra");assert.equal(sp,S-BigInt(depth*16));memory(vm,sp,bytes(x));memory(vm,sp+8n,bytes(ra));frames.push([sp,ra,x]);saved++;if(sp<min)min=sp;}
    if(pc===base){baseSeen++;regs(vm,{sp:S-BigInt(n*16)});}
    if(pc===f+36n){const [sp,ra]=frames.pop();regs(vm,{sp,ra});restored++;}
   });
   assert.equal(ninthSeen,1);assert.equal(baseSeen,1);assert.equal(saved,n);assert.equal(restored,n);assert.equal(min,S-BigInt(n*16));assert.equal(frames.length,0);regs(vm,{s1:sum,s2:fact,s3:0,sp:S,s0:S});
  });
 }
 const f=await src("stack-arguments-recursion-exercise");
 await observe(f,"inspect_result",vm=>regs(vm,{s1:9,s2:0,s3:0}));
});

test("RV64 call-stack readiness and breakpoints ignore the inactive Pico branch without changing line numbers",async()=>{
 const {callStackMissingSave,callStackStartLine}=await import("../site/course/call-stack-observation.js");
 const lesson={id:"nested-call-repair"};
 const fault=await src("nested-call-repair");
 const lines=fault.split("\n"),first=lines.findIndex(line=>line.trim()==="nop")+1;
 assert.equal(callStackMissingSave(fault,lesson),first);
 assert.equal(callStackStartLine(fault,lesson,"explore"),first);
 const repaired=fault.replace("    nop\n","    sd ra, 8(sp)\n");
 assert.equal(callStackMissingSave(repaired,lesson),null);
 assert.equal(callStackStartLine(repaired,lesson,"explore"),repaired.split("\n").findIndex(l=>l.trim()==="jal ra, add_then_double")+1);
});
