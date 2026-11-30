// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {mkdtemp,writeFile,chmod,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {build} from "./course-runner.js";
import {alternative,broken,cases,lesson,reference,signed,withInput} from "../tests/fixtures/digit-counter-cases.js";

const directory=await mkdtemp(join(tmpdir(),"riscv-digit-counter-"));
let count=0;
try{
  async function check(source,input,expected,faulty=false){
    const program=withInput(source,input).replace(/inspect_result:[\s\S]*$/,`inspect_result:
    li a0,2
    li a4,${input}
    bne t0,a4,exit
    li a0,1
    li a4,${expected}
    bne t2,a4,exit
    li a0,0
exit:
    li a7,93
    ecall
`);
    const built=await build(program,lesson,{},"linux");
    assert.equal(built.program,program);
    const path=join(directory,"digits.elf");
    await writeFile(path,built.elf);await chmod(path,0o755);
    const result=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[path],{timeout:5000,encoding:"utf8"});
    if(result.error)throw result.error;
    assert.equal(result.status,faulty?1:0,`QEMU input ${input}: ${result.stderr}`);
    count++;
  }
  for(const [input,expected] of cases)await check(reference,input,expected);
  for(const [input,expected] of cases.filter(([a])=>["0","10","0xffffffffffffffff"].includes(a)))await check(alternative,input,expected);
  await check(broken,"0","1",true);
  await check(signed,"0xffffffffffffffff","20",true);
  console.log(`Independent QEMU digit counter cases: ${count} passed`);
}finally{await rm(directory,{recursive:true,force:true});}
