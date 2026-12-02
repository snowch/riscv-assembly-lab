// Copyright © 2026 Christopher Snow
// Independent Linux assertion epilogue; learner instruction body unchanged.
import assert from "node:assert/strict";
import {mkdtemp,writeFile,chmod,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {build} from "./course-runner.js";
import {linkedEncoding} from "../site/course/encoding-observation.js";
import {readElf} from "../site/course/elf.js";
import {exercise,lesson,worked,fresh,compare,faults,sourceFor,controlWords,expected} from "../tests/fixtures/encoding-bj-cases.js";
const directory=await mkdtemp(join(tmpdir(),"riscv-bj-encoding-"));let count=0;
try{
  async function check(c,base){
    const source=sourceFor(c,base);
    const checks=Object.entries(expected(c,0n)).map(([r,n])=>{
      const isLink=r===c.rd&&c.rd!=="x0";
      return (isLink?"    la a4,loop\n    addi a4,a4,"+n:"    li a4,"+n)+"\n    bne "+r+",a4,fail\n";
    }).join("");
    const program=source.replace(/inspect_result:[\s\S]*$/,"inspect_result:\n"+checks+"    li a0,0\n    j exit\nfail:\n    li a0,1\nexit:\n    li a7,93\n    ecall\n");
    const b=await build(program,lesson,{},"linux"),P=BigInt(readElf(b.elf).symbols.get("loop").value);
    for(const [offset,word] of controlWords(c))assert.equal(linkedEncoding(b,P+BigInt(offset)).word,BigInt(word));
    const file=join(directory,"control.elf");await writeFile(file,b.elf);await chmod(file,0o755);
    const result=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[file],{timeout:5000,encoding:"utf8"});
    if(result.error)throw result.error;assert.equal(result.status,0,result.stderr);count++;
  }
  for(const c of [...worked,...compare])await check(c);
  for(const c of [...fresh,...faults])await check(c,exercise);
  console.log("Independent QEMU B/J encoding checks:",count,"passed");
}finally{await rm(directory,{recursive:true,force:true});}
