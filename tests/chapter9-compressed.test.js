// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {build} from "../tools/course-runner.js";
import {resolveBreakpoints} from "../site/course/debugging.js";import {src,regs,sym,step,observe} from "./fixtures/chapter9-runtime.js";
test("9.1 actual mixed-width PC, source breakpoint boundaries and fresh outputs",async()=>{
 const s=await src("compressed-mixed-width");
 for(const [a,b,c] of [[7,5,-2],[3,4,-1],[-5,7,2],[31,-16,-32]]){
  const p=s.replace("c.li t0,7","c.li t0,"+a).replace("addi t0,t0,5","addi t0,t0,"+b).replace("c.addi t0,-2","c.addi t0,"+c);
  await observe(p,"_start",(vm,built)=>{const A=sym(built,"_start");assert.deepEqual(built.disassembly.slice(0,4).map(x=>BigInt(x.address)-A),[0n,2n,6n,8n]);assert.deepEqual(resolveBreakpoints(built,{addresses:[A,A+2n,A+4n,A+6n]}),[A,A+2n,A+6n]);step(vm);regs(vm,{t0:a});assert.equal(vm.read_pc(),A+2n);step(vm);regs(vm,{t0:a+b});assert.equal(vm.read_pc(),A+6n);step(vm);regs(vm,{t0:a+b+c});assert.equal(vm.read_pc(),A+8n);});
 }
});
test("9.1 actual invalid compressed immediate diagnostic and full-width repaired path",async()=>{
 await assert.rejects(build(await src("compressed-mixed-width-exercise"),{kind:"program",language:"asm"}),/illegal operands|improper|invalid/i);
 const p=await src("compressed-mixed-width-repair");await observe(p,"_start",(vm,b)=>{const A=sym(b,"_start");for(const [offset,value] of [[4n,32],[8n,37],[10n,35]]){step(vm);assert.equal(vm.read_pc(),A+offset);regs(vm,{t0:value});}});
});
