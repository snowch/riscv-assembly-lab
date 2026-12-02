// Copyright © 2026 Christopher Snow
// Complete 4.4 technical fixture from #86, actual pinned GNU/WASM/xv6 and
// independent Linux QEMU comparison. No learner-facing or hidden source.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {build,execute} from './course-runner.js';
import {observedBytes} from '../site/course/debugging.js';
import {readElf} from '../site/course/elf.js';
const f=name=>readFile(new URL('../tests/fixtures/runtime-misaligned-ld/'+name+'.s',import.meta.url),'utf8');
const src=await f('program'),guardSrc=await f('guard');
const lesson={kind:'program',language:'asm'};
const data=Array.from({length:24},(_,i)=>i+1);
const smoke=process.argv.includes('--smoke'),guestOnly=process.argv.includes('--guest-only');
const cases=smoke?[0,4,8,12,16]:Array.from({length:17},(_,i)=>i);
const sym=(b,name)=>BigInt(readElf(b.elf).symbols.get(name).value);
const expected=n=>data.slice(n,n+8).reduce((v,x,i)=>v|(BigInt(x)<<BigInt(i*8)),0n);
const hex=n=>'0x'+BigInt.asUintN(64,n).toString(16).padStart(16,'0');
const hash=b=>createHash('sha256').update(b).digest('hex');
const failures=[];
const qemu=process.env.RISCV_QEMU??'qemu-riscv64';
if(!guestOnly){
 const version=spawnSync(qemu,['--version'],{encoding:'utf8'});if(version.error)throw version.error;assert.equal(version.status,0);
 console.log('QEMU',version.stdout.split('\n')[0]);
}
const d=await mkdtemp(join(tmpdir(),'misaligned87-'));
try{
 for(const n of cases){
  const p=src.replace('li t1, 8','li t1, '+n),b=await build(p,lesson);assert.equal(b.program,p);
  const A=sym(b,'bytes'),at=sym(b,'inspect_address'),end=sym(b,'inspect_result');
  const r=execute(b.elf,{debugEntry:at});assert.ok(r.paused);
  try{
   assert.equal(r.vm.read_pc(),at);assert.equal(A%8n,0n);assert.equal(r.vm.read_register(29),A+BigInt(n));assert.equal(r.vm.read_register(28),BigInt(n%8));
   assert.equal(r.vm.read_register(7),0xffffffffffffffffn);assert.deepEqual(observedBytes(r.vm,A,data.length),data);
   r.vm.run_cycles(1);
   const actual=r.vm.read_register(7),pc=r.vm.read_pc();
   assert.equal(pc,end);assert.deepEqual(observedBytes(r.vm,A,data.length),data);
   assert.equal(r.vm.read_register(29),A+BigInt(n));assert.equal(r.vm.read_register(28),BigInt(n%8));
   let serial=r.output.replaceAll('\r','');
   for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__');i++){
    r.vm.run_cycles(100000);for(let c;(c=r.vm.get_output())!==0;)if(c!==13)serial+=String.fromCharCode(c);
   }
   assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(serial,/usertrap\(\)/);
   if(actual!==expected(n))failures.push(n);
   console.log('GUEST',JSON.stringify({offset:n,pc:hex(pc),address:hex(A+BigInt(n)),actual:hex(actual),expected:hex(expected(n)),elfSha256:hash(b.elf),success:actual===expected(n)}));
  }finally{r.vm.free();}
  if(guestOnly)continue;
  // Same visible load body, independent expected constant, explicitly Linux exit.
  const linux=p.replace('    li a0, 0\n    li a7, 2\n    ecall',`    li t5, ${hex(expected(n))}\n    xor t5,t5,t2\n    snez a0,t5\n    li a7,93\n    ecall`);
  const lb=await build(linux,lesson,{},'linux');assert.equal(lb.program,linux);
  const file=join(d,'program.elf');await writeFile(file,lb.elf);await chmod(file,0o755);
  const result=spawnSync(qemu,[file],{encoding:'utf8',timeout:10000});if(result.error)throw result.error;assert.equal(result.status,0,'QEMU expected bytes at offset '+n);
  console.log('QEMU_CASE',n,'PASS',hash(lb.elf));
 }
}finally{await rm(d,{recursive:true,force:true});}
// Existing #86 documented inaccessible-address fault fixture, unchanged.
const gb=await build(guardSrc,lesson);assert.equal(gb.program,guardSrc);
const guard=sym(gb,'lesson_data')+64n;assert.equal(guard%4096n,0n);
assert.equal(BigInt(Math.max(...gb.segments.map(s=>s.address+s.memorySize))),guard);
const gr=execute(gb.elf);assert.equal(gr.paused,false);assert.match(gr.output,/usertrap\(\)/);assert.match(gr.output,/000000000000000d/);assert.ok(gr.output.includes(guard.toString(16).padStart(16,'0')));
console.log('EXISTING_GUARD',hex(guard),gr.output.match(/usertrap[^\n]+|sepc[^\n]+/g));
console.log('SUMMARY',JSON.stringify({guest:cases.length-failures.length,guestFailures:failures,qemu:guestOnly?null:cases.length,existingGuard:'pass'}));
assert.deepEqual(failures,[],'All LD offsets must return the addressed 8 bytes');
