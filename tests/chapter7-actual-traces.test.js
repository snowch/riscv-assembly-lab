// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {registerIndex} from "../site/course/model.js";
import {src,bytes,regs,sym,linePC,memory,step,trace,observe} from "./fixtures/chapter7-runtime.js";
import {estimate,cache} from "./fixtures/chapter7-model.js";
const r=(vm,n)=>vm.read_register(registerIndex(n));
test("7.1 actual retired user-body instruction count, not emulator cycles",async()=>{
 const s=await src("clock-latency-throughput");
 for(const [inc,result] of [[1,13],[-2,10]]){
  const p=s.replace("addi t2,t2,1","addi t2,t2,"+inc);
  await observe(p,"_start",(vm,b)=>{let pcs=[];trace(vm,sym(b,"inspect_result"),pc=>pcs.push(pc));assert.equal(pcs.length,4);regs(vm,{t2:result});});
 }
});
test("7.2 actual four independent instructions and final values, separate from pipeline model",async()=>{
 const s=await src("five-stage-pipeline");
 await observe(s,"_start",(vm,b)=>{let pcs=[];trace(vm,sym(b,"inspect_result"),pc=>pcs.push(pc));assert.equal(pcs.length,4);regs(vm,{t0:3,t1:4,t2:5,t3:6});});
});
test("7.3 actual linked load bytes and dependent register checkpoints",async()=>{
 const s=await src("data-hazards-forwarding");
 for(const [v,t1,a,b,c] of [[7,5,7,12,17],[0,9,0,9,18],[-4,2,-4,-2,0],[13,13,13,26,39]]){
  const p=s.replace("value: .dword 7","value: .dword "+v).replace("li t1,5","li t1,"+t1);
  await observe(p,"load_begin",(vm,built)=>{const A=sym(built,"value"),P=sym(built,"load_begin");regs(vm,{t0:A,t1});memory(vm,A,bytes(v));step(vm);assert.equal(vm.read_pc(),P+4n);regs(vm,{t2:a});step(vm);assert.equal(vm.read_pc(),P+8n);regs(vm,{t3:b});step(vm);assert.equal(vm.read_pc(),sym(built,"inspect_result"));regs(vm,{t2:a,t3:b,t4:c});});
 }
});
test("7.4 actual branch target/fallthrough and body counts",async()=>{
 const s=await src("control-hazards-flush");
 for(const n of [1,2,3,4,5,6]){
  const p=s.replace("li t0,3","li t0,"+n);
  await observe(p,"loop",(vm,b)=>{const L=sym(b,"loop"),E=sym(b,"inspect_result"),B=linePC(b,p,"bnez t0,loop");let pcs=[],outcomes=[];
   while(vm.read_pc()!==E&&pcs.length<24){const pc=vm.read_pc();pcs.push(pc);step(vm);if(pc===B){assert.ok([L,E].includes(vm.read_pc()));outcomes.push(vm.read_pc()===L?"T":"N");}}
   assert.equal(vm.read_pc(),E);assert.equal(pcs.length,3*n);assert.equal(outcomes.join(""),"T".repeat(n-1)+"N");regs(vm,{t0:0,t1:n});});
 }
});
async function arrayTrace(p,stride,result){
 let observed;
 await observe(p,"loop",(vm,b)=>{
  const A=sym(b,"array"),L=sym(b,"loop"),E=sym(b,"inspect_result"),B=linePC(b,p,"bnez t1,loop");let pcs=[],offsets=[],branches=[];
  assert.equal(A%32n,0n);
  while(vm.read_pc()!==E&&pcs.length<21){const pc=vm.read_pc();pcs.push(pc);if(pc===L){const address=r(vm,"t0");assert.ok(address>=A&&address+8n<=A+128n);offsets.push(Number(address-A));}step(vm);if(pc===B){assert.ok([L,E].includes(vm.read_pc()));branches.push(vm.read_pc()===L?"T":"N");}}
  assert.equal(vm.read_pc(),E);assert.equal(pcs.length,20);assert.deepEqual(offsets,[0,stride,stride*2,stride*3]);assert.deepEqual(branches,["T","T","T","N"]);regs(vm,{t2:result,t1:0});
  observed={count:pcs.length,offsets,branches};
 });
 return observed;
}
test("7.9 actual four load addresses and sums with three safe stride edits",async()=>{
 const s=await src("sequential-strided-arrays");
 for(const [stride,sum,m16,m32] of [[8,10,2,1],[16,16,4,2],[32,28,4,4]]){
  const p=s.replace("li t4,8","li t4,"+stride),actual=await arrayTrace(p,stride,sum);
  // Explicit normalization to byte offsets from linked A, then independent model.
  assert.equal(cache(actual.offsets,{line:16}).misses,m16);assert.equal(cache(actual.offsets,{line:32}).misses,m32);
 }
});
test("7.10 actual functional arithmetic outputs, no inferred issue order",async()=>{
 const s=await src("superscalar-renaming-ooo");
 for(const [a,b,c,d,result] of [[3,4,5,6,[12,11,15,15]],[0,9,-4,2,[0,-2,0,7]],[-2,7,8,-1,[-14,7,-16,14]]]){
  const p=s.replace("li t0,3","li t0,"+a).replace("li t1,4","li t1,"+b).replace("li t2,5","li t2,"+c).replace("li t3,6","li t3,"+d);
  await observe(p,"begin",(vm,built)=>{let pcs=[];trace(vm,sym(built,"inspect_result"),pc=>pcs.push(pc));assert.equal(pcs.length,4);regs(vm,Object.fromEntries(["t4","t5","t6","a1"].map((n,i)=>[n,result[i]])));});
 }
});
test("7.11 real faulty and repaired trace, independent additive model after explicit actual capture",async()=>{
 const s=await src("integrated-performance-comparison-reference"),fault=await src("integrated-performance-comparison");
 assert.equal(fault.replace("sub t2,t2,t3","add t2,t2,t3"),s);
 await arrayTrace(fault,8,-10);
 for(const [stride,sum,first,expected] of [[8,10,null,44],[16,16,null,54],[32,28,null,54],[8,8,[-1,3,-2,8],44],[8,0,[0,0,0,0],44]]){
  let p=s.replace("li t4,8","li t4,"+stride);if(first)p=p.replace("array: .dword 1,2,3,4,","array: .dword "+first.join(",")+",");
  const actual=await arrayTrace(p,stride,sum);assert.equal(estimate(actual).total,expected);assert.equal(estimate(actual,{forwarding:false}).total,expected+12);
 }
});
