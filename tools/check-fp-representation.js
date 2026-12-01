// Copyright © 2026 Christopher Snow
// Stage 1 #84: actual pinned guest + independent Linux QEMU scalar fixtures.
// The generated complete program is retained verbatim: no hidden learner wrapper.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {build,execute} from './course-runner.js';
import {observedBytes,resolveBreakpoints} from '../site/course/debugging.js';
const fixturePath=new URL('../tests/fixtures/runtime-fp-representation/program.s',import.meta.url);
const hex=x=>'0x'+BigInt.asUintN(64,BigInt(x)).toString(16).padStart(16,'0');
const box=x=>0xffffffff00000000n|BigInt(x);
const signed32=x=>BigInt.asUintN(64,BigInt.asIntN(32,BigInt(x)));
const byteHex=xs=>xs.map(v=>v===null?'??':v.toString(16).padStart(2,'0')).join(' ');
const rawBytes=(x,n)=>Array.from({length:n},(_,i)=>Number((x>>BigInt(i*8))&255n));
const cases=[];
const append=(name,body,regs,memory)=>cases.push({name,body,regs:regs.map(BigInt),memory});
for(const bits of [0,0x80000000,0x3fc00000,0xbfc00000,1,0x007fffff,0x7f800000,0xff800000,0x7fc12345,0x7f812345]){
  append('single_move_'+bits.toString(16),`li t4, ${hex(bits)}\nsw t4, 0(t0)\nflw ft0, 0(t0)\nfsw ft0, 8(t0)\nfmv.x.w t1, ft0\nfmv.x.d t2, ft0\nfmv.w.x ft1, t1\nfmv.x.d t3, ft1\ncsrr t5, fflags`,[signed32(bits),box(bits),box(bits),0],{offset:8,width:4,bits:BigInt(bits)});
}
for(const bits of [0n,0x8000000000000000n,0x3ff8000000000000n,0xbff8000000000000n,1n,0x000fffffffffffffn,0x7ff0000000000000n,0xfff0000000000000n,0x7ff8000000001234n,0x7ff0000000001234n]){
  append('double_move_'+bits.toString(16),`li t4, ${hex(bits)}\nsd t4, 0(t0)\nfld ft0, 0(t0)\nfsd ft0, 8(t0)\nfmv.x.d t1, ft0\nld t2, 8(t0)\nfmv.d.x ft1, t1\nfmv.x.d t3, ft1\ncsrr t5, fflags`,[bits,bits,bits,0],{offset:8,width:8,bits});
}
for(const [label,a,b,mode,result,flags] of [
 ['exact',box(0x3fc00000),box(0x40100000),'rne',0x40700000,0],
 ['negative_zero',box(0x80000000),box(0x80000000),'rne',0x80000000,0],
 ['opposite_zero',box(0),box(0x80000000),'rne',0,0],
 ['down_zero',box(0),box(0x80000000),'rdn',0x80000000,0],
 ['subnormal',box(1),box(1),'rne',2,0],
 ['largest_subnormal',box(0x007fffff),box(1),'rne',0x00800000,0],
 ['overflow',box(0x7f7fffff),box(0x7f7fffff),'rne',0x7f800000,5],
 ['infinities',box(0x7f800000),box(0xff800000),'rne',0x7fc00000,16],
 ['qnan',box(0x7fc12345),box(0x3fc00000),'rne',0x7fc00000,0],
 ['snan',box(0x7f812345),box(0x3fc00000),'rne',0x7fc00000,16],
 ['unboxed',0x000000003fc00000n,box(0x3fc00000),'rne',0x7fc00000,0],
]){
  append('single_add_'+label,`li t4, ${hex(a)}\nfmv.d.x ft0, t4\nli t4, ${hex(b)}\nfmv.d.x ft1, t4\nfadd.s ft2, ft0, ft1, ${mode}\nfmv.x.d t1, ft2\nfsw ft2, 8(t0)\nlw t2, 8(t0)\ncsrr t3, fflags\ncsrr t5, frm`,[box(result),signed32(result),flags,0],{offset:8,width:4,bits:BigInt(result)});
}
for(const [sign,a,b] of [['positive',0x3ff0000000000000n,0x3ca0000000000000n],['negative',0xbff0000000000000n,0xbca0000000000000n]]){
  for(const [i,mode] of ['rne','rtz','rdn','rup','rmm'].entries()){
    for(const dynamic of [false,true]){
      const result=a+BigInt((sign==='negative'?i===2:i===3)||i===4);
      append(`double_add_${sign}_${mode}_${dynamic?'dynamic':'explicit'}`,`li t4, ${hex(a)}\nfmv.d.x ft0, t4\nli t4, ${hex(b)}\nfmv.d.x ft1,t4\nli t4, 16\ncsrw fflags, t4\n${dynamic?`li t4, ${i}\ncsrw frm, t4\n`:''}fadd.d ft2,ft0,ft1,${dynamic?'dyn':mode}\nfmv.x.d t1,ft2\nfsd ft2,8(t0)\nld t2,8(t0)\ncsrr t3,fflags\ncsrr t5,frm`,[result,result,17,dynamic?i:0],{offset:8,width:8,bits:result});
    }
  }
}
append('double_add_exact_after_clear',`li t4, ${hex(0x3ff8000000000000n)}\nfmv.d.x ft0,t4\nli t4, ${hex(0x4002000000000000n)}\nfmv.d.x ft1,t4\nli t4,31\ncsrw fflags,t4\ncsrw fflags,zero\nfadd.d ft2,ft0,ft1,rne\nfmv.x.d t1,ft2\nfsd ft2,8(t0)\nld t2,8(t0)\ncsrr t3,fflags\ncsrr t5,frm`,[0x400e000000000000n,0x400e000000000000n,0,0],{offset:8,width:8,bits:0x400e000000000000n});
// Existing format conversion instructions also write/read boxed values.
for(const [name,input,op,output,flags] of [
 ['narrow_exact',0x3ff8000000000000n,'fcvt.s.d ft2,ft0,rne',box(0x3fc00000),0],
 ['widen_exact',box(0xbfc00000),'fcvt.d.s ft2,ft0',0xbff8000000000000n,0],
 ['widen_invalid_box',0x3fc00000n,'fcvt.d.s ft2,ft0',0x7ff8000000000000n,0],
 ['widen_snan',box(0x7f812345),'fcvt.d.s ft2,ft0',0x7ff8000000000000n,16],
])append(name,`li t4, ${hex(input)}\nfmv.d.x ft0,t4\n${op}\nfmv.x.d t1,ft2\nfsd ft2,8(t0)\nld t2,8(t0)\ncsrr t3,fflags\ncsrr t5,frm`,[output,output,flags,0],{offset:8,width:8,bits:output});
const prelude='# Complete runtime qualification program (not learner source).\n.option norvc\n.text\n.globl _start\n_start:\n    la t0, lesson_data\n';
const sourceBody=checks=>cases.map((c,i)=>`\n# ${c.name}\n    csrw fflags, zero\n    csrw frm, zero\n    ${c.body.replaceAll('\n','\n    ')}\ncase_${i}:\n${checks?c.regs.map((v,j)=>`    li t4, ${hex(v)}\n    bne ${['t1','t2','t3','t5'][j]}, t4, failed\n`).join('')+rawBytes(c.memory.bits,c.memory.width).map((v,j)=>`    lbu t6, ${c.memory.offset+j}(t0)\n    li t4, ${v}\n    bne t6, t4, failed\n`).join(''):'    nop\n'}`).join('');
const data='.data\n.align 3\nlesson_data:\n    .dword 0, 0\n';
const guest=prelude+sourceBody(false)+'\n    li a0, 0\n    li a7, 2\n    ecall\n'+data;
if(process.argv.includes('--write-fixture'))await writeFile(fixturePath,guest);
assert.equal(await readFile(fixturePath,'utf8'),guest);
// Browser replay shares only the static expected vectors, not runtime results.
if(process.argv.includes('--expectations-only')){
 console.log(JSON.stringify(cases.map((c,i)=>({name:c.name,symbol:'case_'+i,regs:c.regs.map(hex),offset:c.memory.offset,bytes:rawBytes(c.memory.bits,c.memory.width)}))));
 process.exit(0);
}

const lesson={id:'source-to-machine',kind:'program',language:'asm'};
const built=await build(guest,lesson);assert.equal(built.program,guest);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
console.log('GUEST_ELF_SHA256',digest(built.elf));
const {vm,output,paused}=execute(built.elf,{debugEntry:built.entry});assert.ok(paused);
try{
  for(const [i,c] of cases.entries()){
    const [address]=resolveBreakpoints(built,{symbols:['case_'+i]});assert.notEqual(address,undefined);
    assert.ok(vm.run_until_breakpoints(new BigUint64Array([address]),10000),c.name);assert.equal(vm.read_pc(),address);
    const actual=[6,7,28,30].map(reg=>BigInt.asUintN(64,vm.read_register(reg)));
    assert.deepEqual(actual,c.regs,c.name);
    const bytes=observedBytes(vm,BigInt(built.data)+BigInt(c.memory.offset),c.memory.width);
    assert.deepEqual(bytes,rawBytes(c.memory.bits,c.memory.width),c.name);
    console.log('GUEST',c.name,JSON.stringify({pc:hex(address),regs:actual.map(hex),bytes:byteHex(bytes)}));
  }
  let serial=output.replaceAll('\r','');
  for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__');i++){
    vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);
  }
  assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
}finally{vm.free();}
const guestOnly=process.argv.includes('--guest-only');
if(!guestOnly){
const qemu=process.env.RISCV_QEMU??'qemu-riscv64';
const version=spawnSync(qemu,['--version'],{encoding:'utf8'});if(version.error)throw version.error;assert.equal(version.status,0);
const linux=prelude+sourceBody(true)+'\n    li a0,0\n    j exit\nfailed:\n    li a0,1\nexit:\n    li a7,93\n    ecall\n'+data;
const linuxBuilt=await build(linux,lesson,{},'linux');assert.equal(linuxBuilt.program,linux);
const dir=await mkdtemp(join(tmpdir(),'fp84-'));
try{const file=join(dir,'program.elf');await writeFile(file,linuxBuilt.elf);await chmod(file,0o755);
  const result=spawnSync(qemu,[file],{encoding:'utf8',timeout:10000});if(result.error)throw result.error;assert.equal(result.status,0,result.stderr);
  console.log('QEMU',version.stdout.split('\n')[0],digest(linuxBuilt.elf));
}finally{await rm(dir,{recursive:true,force:true});}
}
console.log('SUMMARY',JSON.stringify({vectors:cases.length,guestPassed:cases.length,independentQemuAssertions:guestOnly?null:cases.length,independentQemuMemoryBytes:guestOnly?null:cases.reduce((n,c)=>n+c.memory.width,0),actualGuestReturn:true}));
