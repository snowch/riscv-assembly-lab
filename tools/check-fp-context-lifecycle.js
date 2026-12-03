// Copyright © 2026 Christopher Snow
// Explicit technical fixture, actual cold/restored guest process switches.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build,execute,load} from './course-runner.js';
import {readElf} from '../site/course/elf.js';
import {createXv6} from '../site/xv6-checkpoint.mjs';
import * as runtime from '../site/vendor/runtime/riscv_emu_rust_wasm.js';
import {replaceGuestFile} from '../site/filesystem.js';
const source=await readFile(new URL('../tests/fixtures/runtime-fp-context/lifecycle.s',import.meta.url),'utf8');
const b=await build(source,{id:'source-to-machine',kind:'program',language:'asm'});assert.equal(b.program,source);
const sym=n=>BigInt(readElf(b.elf).symbols.get(n).value);
const parent=[0x8000000000000000n,0n,0xffffffff3fc00000n,0x7ff8123456789abcn,...Array.from({length:28},(_,i)=>0x3ff0000000000000n+BigInt(i+4)*0x100001n),40n];
const child=[0n,0x8000000000000000n,0xffffffffc0000000n,0x7ff8000012345678n,...Array.from({length:28},(_,i)=>0x4000000000000000n+BigInt(i+4)*0x200003n),97n];
const child2=[0x8000000000000000n,0n,0xffffffffbf800000n,0x7ff8abcdef012345n,...Array.from({length:28},(_,i)=>0x4010000000000000n+BigInt(i+4)*0x300005n),84n];
const zero=Array(33).fill(0n);
const kernelBytes=await load('images/kernel');
// Actual pinned GCC16 allocproc success epilogue: objdump -d --disassemble=allocproc
// gives local symbol 0x80003650 and ret (8082) at +0xd4. Guard this PC against
// the exact kernel hash; a rebuilt kernel requires a fresh disassembly review.
assert.equal(createHash('sha256').update(kernelBytes).digest('hex'),'9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4');
const h=n=>'0x'+BigInt.asUintN(64,n).toString(16).padStart(16,'0');
for(const mode of ['cold','restored']){
 let vm,output='';
 try{
  if(mode==='cold'){const r=execute(b.elf,{debugEntry:b.entry});assert.ok(r.paused);vm=r.vm;output=r.output;}
  else{
   const kernel=await load('images/kernel'),disk=await load('images/fs.img');
   const restored=await createXv6(runtime,{kernel,disk,runtimeBytes:await load('vendor/runtime/riscv_emu_rust_wasm_bg.wasm'),checkpoint:{metadata:JSON.parse(await readFile(new URL('../site/images/boot-checkpoint.json',import.meta.url),'utf8')),bytes:await load('images/boot-checkpoint.bin')},runDisk:replaceGuestFile(disk,'workbench',b.elf)});
   assert.ok(restored.restored);vm=restored.vm;
   let sent=false;
   for(let i=0;i<1000;i++){
    if(sent&&vm.run_until_breakpoints(new BigUint64Array([BigInt(b.entry)]),100000))break;
    if(!sent)vm.run_cycles(100000);
    for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);
    if(!sent&&output.endsWith('$ ')){for(const byte of new TextEncoder().encode('workbench; echo __COURSE_DONE__\n'))vm.put_input(byte);sent=true;}
   }
   assert.equal(vm.read_pc(),BigInt(b.entry));
  }
  const missing=new Uint8Array(1),swtch=vm.get_address_of_symbol('swtch',missing);assert.equal(missing[0],0);
  const yieldpc=vm.get_address_of_symbol('yield',missing);assert.equal(missing[0],0);assert.notEqual(yieldpc,0n);
  const allocproc=vm.get_address_of_symbol('allocproc',missing);assert.equal(missing[0],0);assert.equal(allocproc,0x80003650n);
  const allocReturn=allocproc+0xd4n,childSlots=[],childPids=[];
  let switches=0,yields=0;
  const checkpoints = [
    ['parent_before_fork1',parent],
    ['child1_inherit',parent],['child1_own',child],['child1_syscall',child],['child1_sleep1',child],
    ['child1_timer',child,true],['child1_sleep2',child],['parent_after_wait1',parent],
    ['child2_inherit',parent],['child2_own',child2],['child2_syscall',child2],['child2_sleep1',child2],
    ['child2_timer',child2,true],['child2_sleep2',child2],['parent_after_wait2',parent],
    ['exec_first_zero',zero],['exec_first_dirty',child2],['exec_second_zero',zero]
  ];
  for(const [name,expected,requireTimer] of checkpoints){
   const oldYields=yields;
   const pc=sym(name);let reached=false;
   for(let i=0;i<1000;i++){if(vm.run_until_breakpoints(new BigUint64Array([pc,swtch,yieldpc,allocReturn]),100000)){if(vm.read_pc()===swtch){switches++;continue;}if(vm.read_pc()===yieldpc){yields++;continue;}if(vm.read_pc()===allocReturn){const ptr=vm.read_register(10);assert.ok(ptr>0n);childSlots.push(ptr);continue;}reached=true;break;}}
   assert.ok(reached,name);const sampled=Array.from({length:33},(_,i)=>{const error=new Uint8Array(1),value=vm.load_doubleword(sym('observed')+BigInt(i*8),error);assert.equal(error[0],0);return BigInt.asUintN(64,value);});
   assert.deepEqual(sampled,expected,name);if(name.endsWith('_syscall'))childPids.push(vm.read_register(10));if(requireTimer)assert.ok(yields>oldYields,'actual kernel timer yield during bounded compute: '+name);console.log('LIFECYCLE',JSON.stringify({mode,name,pc:h(pc),switches,yields,timerYieldsSincePrevious:yields-oldYields,raw:sampled.map(h)}));
  }
  assert.ok(switches>0);assert.equal(childSlots.length,2);assert.equal(childSlots[0],childSlots[1],'actual second child allocation reused first child proc slot');
  assert.equal(childPids.length,2);assert.ok(childPids.every(p=>p>0n));assert.notEqual(childPids[0],childPids[1],'separate child process identities');
  output=output.replaceAll('\r','');for(let i=0;i<1200&&!output.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);}
  assert.match(output,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(output,/usertrap\(\)/);
  console.log('SUMMARY',JSON.stringify({mode,switches,yields,childSlots:childSlots.map(h),childPids:childPids.map(h),all32PlusFcsrChecks:18*33,actualGuestReturn:true}));
 }finally{vm?.free();}
}
