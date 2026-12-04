// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build,execute} from "../../tools/course-runner.js";
import {readElf} from "../../site/course/elf.js";
import {registerIndex} from "../../site/course/model.js";
import {observedBytes,resolveBreakpoints} from "../../site/course/debugging.js";
const src=async name=>readFile(new URL("../../content/chapter-11/"+name+".s",import.meta.url),"utf8");
const u=x=>BigInt.asUintN(64,BigInt(x));
const bytes=x=>Array.from({length:8},(_,i)=>Number((u(x)>>BigInt(i*8))&255n));
const regs=(vm,expected)=>{for(const [r,v] of Object.entries(expected))assert.equal(vm.read_register(registerIndex(r)),u(v),r);};
const sym=(b,name)=>BigInt(readElf(b.elf).symbols.get(name).value);
const linePC=(b,s,line)=>resolveBreakpoints(b,{lines:[s.split("\n").findIndex(x=>x.trim()===line)+1]})[0];
const memory=(vm,a,expected)=>assert.deepEqual(observedBytes(vm,a,expected.length),expected);
const step=vm=>vm.run_cycles(1);
const trace=(vm,end,visit)=>{let count=0;while(vm.read_pc()!==end&&count++<500){visit(vm.read_pc());step(vm);}assert.equal(vm.read_pc(),end);};
async function observe(s,start,fn){
 const b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);
 const at=start.startsWith("line:")?linePC(b,s,start.slice(5)):sym(b,start);
 assert.ok(at); const result=execute(b.elf,{debugEntry:at});assert.ok(result.paused);
 const {vm}=result;
 try{assert.equal(vm.read_pc(),at);fn(vm,b);let out=result.output;
  for(let i=0;i<1200&&!out.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)out+=String.fromCharCode(c);}
  assert.match(out.replaceAll("\r",""),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  assert.doesNotMatch(out,/usertrap\(\)/);
 }finally{vm.free();}
}

export {src,u,bytes,regs,sym,linePC,memory,step,trace,observe};
