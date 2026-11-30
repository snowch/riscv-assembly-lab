// Copyright © 2026 Christopher Snow
// Independent Linux assertion epilogue; original teaching instructions unchanged.
import assert from "node:assert/strict";
import {mkdtemp,writeFile,chmod,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {build} from "./course-runner.js";
import {linkedEncoding,encodingSourceLine} from "../site/course/encoding-observation.js";
import {resolveBreakpoints} from "../site/course/debugging.js";
import {starter,exercise,lesson,cases,variants,wrong,singleFaults,sourceFor,resultRegs} from "../tests/fixtures/encoding-is-cases.js";
const directory=await mkdtemp(join(tmpdir(),"riscv-is-encoding-"));let count=0;
try{
  async function check(c,base=starter){
    const checks=Object.entries({t1:c.imm??-8,zero:0,...Object.fromEntries(resultRegs.map((r,i)=>[r,c.values[i]]))}).map(([r,n])=>"    li a4,"+n+"\n    bne "+r+",a4,fail\n").join("");
    const program=sourceFor(c,base).replace(/inspect_result:[\s\S]*$/,"inspect_result:\n    la a4,words\n    addi a4,a4,8\n    bne t0,a4,fail\n"+checks+"    li a0,0\n    j exit\nfail:\n    li a0,1\nexit:\n    li a7,93\n    ecall\n");
    const built=await build(program,lesson,{},"linux"),[pc]=resolveBreakpoints(built,{lines:[encodingSourceLine(program,"i-s")]});
    for(const [i,word] of [c.immWord??0xff800313,c.ldWord,c.sdWord].entries())assert.equal(linkedEncoding(built,pc+4n*BigInt(i)).word,BigInt(word));
    const file=join(directory,"offsets.elf");await writeFile(file,built.elf);await chmod(file,0o755);
    const result=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[file],{timeout:5000,encoding:"utf8"});
    if(result.error)throw result.error;assert.equal(result.status,0,result.stderr);count++;
  }
  for(const c of [...cases,...variants])await check(c);
  for(const c of cases){await check(c,exercise);await check(wrong,exercise);}
  for(const c of singleFaults)await check(c,exercise);
  console.log("Independent QEMU I/S encoding checks:",count,"passed");
}finally{await rm(directory,{recursive:true,force:true});}
