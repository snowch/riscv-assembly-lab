// Copyright © 2026 Christopher Snow
// Independent Linux/QEMU checks, not learner source or xv6 syscall emulation.
// Keep the exact teaching body; replace only the exit block with explicit
// test assertions and Linux exit. The browser runs the original xv6 source.
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {build} from './course-runner.js';
const read=name=>readFile(new URL('../content/chapter-2/'+name,import.meta.url),'utf8');
const lesson=JSON.parse(await read('jump-next-pc.json')),starter=await read('jump-next-pc.s'),exercise=await read('jump-next-pc-exercise.s');
const inputs=(s,a,b)=>s.replace('addi t2,x0,7','addi t2,x0,'+a).replace('addi t2,t2,3','addi t2,t2,'+b);
const dir=await mkdtemp(join(tmpdir(),'riscv-jump-reference-'));
let count=0;
try{
  async function run(source,expected,link,odd=false){
    const epilogue=`inspect_result:
    li t3,${expected}
    bne t2,t3,failed
    la t3,${link}
    ${odd?'addi t3,t3,1':''}
    bne t0,t3,failed
    li t4,0
    bne x0,t4,failed
    li a0,0
    j exit
failed:
    li a0,1
exit:
    li a7,93
    ecall
`;
    assert.ok(source.includes('inspect_result:\n    addi a0,x0,0\n    addi a7,x0,2\n    ecall'));
    const linux=source.replace(/inspect_result:\n[\s\S]*$/,epilogue),built=await build(linux,lesson,{},'linux');
    assert.equal(built.program,linux);
    const path=join(dir,'jump.elf');await writeFile(path,built.elf);await chmod(path,0o755);
    const result=spawnSync(process.env.RISCV_QEMU??'qemu-riscv64',[path],{timeout:5000,encoding:'utf8'});
    if(result.error)throw result.error;assert.equal(result.status,0,result.stderr);count++;
  }
  await run(starter,10,'after_jump');
  await run(inputs(starter,-4,2),-2,'after_jump');
  await run(starter.replace('    jalr','    addi t0,t0,1\n    jalr'),10,'after_jump',true);
  for(const [a,b,wrong,right] of lesson.chapterDrafts.exercise.cases){
    await run(inputs(exercise,a,b),wrong,'inspect_result');
    await run(inputs(exercise.replace('jal x0,target','jal t0,target'),a,b),right,'after_jump');
  }
  console.log(`Independent QEMU JAL/JALR checks: ${count} passed`);
}finally{await rm(dir,{recursive:true,force:true});}
