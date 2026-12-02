// Copyright © 2026 Christopher Snow
// Same teaching instruction body; distinct Linux assertion/exit epilogue.
import assert from "node:assert/strict";
import {mkdtemp,writeFile,chmod,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {build} from "./course-runner.js";
import {resolveBreakpoints} from "../site/course/debugging.js";
import {linkedEncoding,encodingSourceLine} from "../site/course/encoding-observation.js";
import {exercise,lesson,worked,fresh,faults,sourceFor,words,expected} from "../tests/fixtures/encoding-u-cases.js";
const directory=await mkdtemp(join(tmpdir(),"riscv-u-encoding-"));let count=0;
try{
  async function check(c,base){
    const source=sourceFor(c,base);
    // First link obtains P, then build with actual address assertions. The
    // epilogue follows the fixed body so its length cannot shift these U words.
    const preliminary=await build(source,lesson,{},"linux"),[P]=resolveBreakpoints(preliminary,{lines:[encodingSourceLine(source,"u")]});
    const checks=Object.entries(expected(c,P)).map(([r,n])=>"    li a4,"+BigInt.asIntN(64,n)+"\n    bne "+r+",a4,fail\n").join("");
    const program=source.replace(/inspect_result:[\s\S]*$/,"inspect_result:\n"+checks+"    li a0,0\n    j exit\nfail:\n    li a0,1\nexit:\n    li a7,93\n    ecall\n");
    const b=await build(program,lesson,{},"linux"),[actualP]=resolveBreakpoints(b,{lines:[encodingSourceLine(program,"u")]});assert.equal(P,actualP);
    for(const [i,word] of words(c).entries())assert.equal(linkedEncoding(b,P+4n*BigInt(i)).word,word);
    const file=join(directory,"upper.elf");await writeFile(file,b.elf);await chmod(file,0o755);
    const r=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[file],{timeout:5000,encoding:"utf8"});if(r.error)throw r.error;assert.equal(r.status,0,r.stderr);count++;
  }
  for(const c of worked)await check(c);
  for(const c of [...fresh,...faults])await check(c,exercise);
  console.log("Independent QEMU U-format checks:",count,"passed");
}finally{await rm(directory,{recursive:true,force:true});}
