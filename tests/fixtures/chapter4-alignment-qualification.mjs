// Copyright © 2026 Christopher Snow
// Explicit capability qualification; fails on incorrect completed LD, not on a genuine trap.
// Run separately from aligned lesson regressions. Never treat a failure as approval.
import assert from "node:assert/strict";
import {build,execute} from "../../tools/course-runner.js";
import {registerIndex} from "../../site/course/model.js";
import {src,sym,regs,bytes,memory,step} from "./chapter4-runtime.js";
const s=await src("alignment-and-target-behavior-target");
const data=Array.from({length:24},(_,i)=>i+1),results=[];
for(const n of [1,4,7,8]){
 const p=s.replace("li t1, 8","li t1, "+n),b=await build(p,{kind:"program",language:"asm"});
 assert.equal(b.program,p);
 const A=sym(b,"bytes"),at=sym(b,"inspect_address"),end=sym(b,"inspect_result"),r=execute(b.elf,{debugEntry:at});assert.ok(r.paused);
 try{
  regs(r.vm,{t4:A+BigInt(n),t3:n%8,t2:-1});
  memory(r.vm,A,data);step(r.vm);
  const pc=r.vm.read_pc(),actual=bytes(r.vm.read_register(registerIndex("t2"))),expected=data.slice(n,n+8);
  let output=r.output;
  for(let i=0;i<1200&&!output.includes("__COURSE_DONE__\n");i++){r.vm.run_cycles(100000);for(let c;(c=r.vm.get_output())!==0;)output+=String.fromCharCode(c);}
  const complete=pc===end,terminal=output.split("\n").filter(line=>line.includes("usertrap")||line.includes("sepc")||line.includes("stval"));
  const passes=complete?actual.every((x,i)=>x===expected[i])&&terminal.length===0:terminal.length>0&&n!==8;
  results.push({offset:n,linkedA:"0x"+A.toString(16),pc:"0x"+pc.toString(16),expectedPC:"0x"+end.toString(16),actual,expected,complete,terminal,passes});
 }finally{r.vm.free();}
}
console.log(JSON.stringify(results,null,2));assert.ok(results.every(r=>r.passes),"SPEC_REQUIRED: pinned xv6 LD completes with incorrect data or unobservable fault");
