// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {build,execute} from "../tools/course-runner.js";import {src,regs,sym,memory,bytes,observe} from "./fixtures/chapter11-runtime.js";
async function capture(s,label,fn){
 const b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);const r=execute(b.elf,{debugEntry:sym(b,label)});assert.ok(r.paused);
 try{fn(r.vm,b,r.output);let out=r.output;for(let i=0;i<1200&&out.split("__COURSE_DONE__").length<3;i++){r.vm.run_cycles(100000);for(let c;(c=r.vm.get_output())!==0;)out+=String.fromCharCode(c);}assert.ok(out.split("__COURSE_DONE__").length>=3);assert.doesNotMatch(out,/usertrap\(\)/);return out;}finally{r.vm.free();}
}
test("11.1 repaired user source and 11.2 actual entry stack/marker; no privileged trace claim",async()=>{
 await observe(await src("privilege-csr-repair"),"inspect_result",vm=>regs(vm,{t2:23}));
 const p=await src("elf-load-stack");
 await observe(p,"_start",(vm,b)=>{assert.equal(vm.read_pc(),sym(b,"_start"));const sp=vm.read_register(2);assert.equal(sp%16n,0n);for(let i=0;i<20&&vm.read_pc()!==sym(b,"inspect_result");i++)vm.run_cycles(1);assert.equal(vm.read_pc(),sym(b,"inspect_result"));regs(vm,{s0:sp,s3:0,t2:"0x1122334455667788"});memory(vm,sym(b,"marker"),bytes("0x1122334455667788"));});
});
test("11.3 genuine user ecall return and actual terminal bytes, not kernel path",async()=>{
 const p=await src("ecall-write");await capture(p,"inspect_result",(vm,b,out)=>{regs(vm,{s0:3});memory(vm,sym(b,"msg"),[72,105,10]);/* stdout may be drained only after completion; actual output checked separately */});
 const b=await build(p,{kind:"program",language:"asm"}),done=execute(b.elf);assert.match(done.output,/Hi\r?\n/);
});
test("11.9 actual ASCII output and counted bytes in pinned guest",async()=>{
 const s=await src("ascii-uppercase-reference");
 for(const [raw,expected] of [["aZ09!\\n","AZ09!\n"],["abc","ABC"],["XYZ","XYZ"],["z{a@","Z{A@"],["",""],["a".repeat(32),"A".repeat(32)]]){
  const p=s.replace('input: .ascii "aZ09!\\n"',`input: .ascii "${raw}"`);
  const stdout=await capture(p,"inspect_result",(vm,b)=>{regs(vm,{s0:expected.length});memory(vm,sym(b,"output"),[...Buffer.from(expected)]);});assert.ok(stdout.includes("workbench; echo __COURSE_DONE__\n"+expected+"__COURSE_DONE__"));
 }
 const wrong=await src("ascii-uppercase-wrong");const p=wrong.replace('input: .ascii "aZ09!\\n"','input: .ascii "z{a@"');await capture(p,"inspect_result",(vm,b)=>{regs(vm,{s0:4});memory(vm,sym(b,"output"),[...Buffer.from("Z[A@")]);});
 const invalid=s.replace('input: .ascii "aZ09!\\n"','input: .ascii "'+"a".repeat(33)+'"');await capture(invalid,"invalid",(vm,b)=>{regs(vm,{t2:33});memory(vm,sym(b,"output"),Array(32).fill(0));});
 const raw=s.replace('input: .ascii "aZ09!\\n"','input: .byte 0,255');
 // get_output currently uses zero as no-byte sentinel; observe this raw pair via
 // genuine paused memory and returned count only, not fabricated terminal bytes.
 const rawBuilt=await build(raw,{kind:"program",language:"asm"}),paused=execute(rawBuilt.elf,{debugEntry:sym(rawBuilt,"inspect_result")});assert.ok(paused.paused);try{regs(paused.vm,{s0:2});memory(paused.vm,sym(rawBuilt,"output"),[0,255]);}finally{paused.vm.free();}
});
