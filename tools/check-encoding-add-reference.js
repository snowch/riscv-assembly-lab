// Copyright © 2026 Christopher Snow
// Same instruction body; independent Linux-compatible assertion and exit epilogue.
import assert from "node:assert/strict";
import {mkdtemp,writeFile,chmod,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {build} from "./course-runner.js";
import {linkedEncoding,encodingSourceLine} from "../site/course/encoding-observation.js";
import {resolveBreakpoints} from "../site/course/debugging.js";
import {starter,exercise,lesson,variants,exercises,sourceFor,bytesOf} from "../tests/fixtures/encoding-add-cases.js";
const directory=await mkdtemp(join(tmpdir(),"riscv-add-encoding-"));let count=0;
try{
  async function check(c,wrong=false){
    const body=sourceFor(wrong?{...c,op:"add t2,t0,t1"}:c,wrong?exercise:starter);
    const checks=Object.entries({t0:c.a,t1:c.b,t2:c.values[0],t3:c.values[1],t4:c.values[2],zero:0}).map(([r,n])=>`    li a4,${n}\n    bne ${r},a4,fail\n`).join("");
    const program=body.replace(/inspect_result:[\s\S]*$/,"inspect_result:\n"+checks+"    li a0,0\n    j exit\nfail:\n    li a0,1\nexit:\n    li a7,93\n    ecall\n");
    const built=await build(program,lesson,{},"linux"),[pc]=resolveBreakpoints(built,{lines:[encodingSourceLine(program)]});
    const actual=linkedEncoding(built,pc);assert.equal(actual.bytes.join(" "),bytesOf(wrong?0x006283b3:c.word));if(wrong)assert.notEqual(actual.word,BigInt(c.word));
    const path=join(directory,"add.elf");await writeFile(path,built.elf);await chmod(path,0o755);
    const result=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[path],{timeout:5000,encoding:"utf8"});
    if(result.error)throw result.error;assert.equal(result.status,wrong?1:0,result.stderr);count++;
  }
  for(const c of variants)await check(c);
  for(const c of exercises){await check(c,true);await check(c);}
  console.log("Independent QEMU ADD encoding checks:",count,"passed");
}finally{await rm(directory,{recursive:true,force:true});}
