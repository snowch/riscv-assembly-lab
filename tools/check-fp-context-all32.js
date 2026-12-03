// Copyright © 2026 Christopher Snow
// Explicit technical fixture, actual cold/restored guest process switches.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build,execute,load} from './course-runner.js';
import {readElf} from '../site/course/elf.js';
import {createXv6} from '../site/xv6-checkpoint.mjs';
import * as runtime from '../site/vendor/runtime/riscv_emu_rust_wasm.js';
import {replaceGuestFile} from '../site/filesystem.js';
const source=await readFile(new URL('../tests/fixtures/runtime-fp-context/all32.s',import.meta.url),'utf8');
const b=await build(source,{id:'source-to-machine',kind:'program',language:'asm'});assert.equal(b.program,source);
const sym=n=>BigInt(readElf(b.elf).symbols.get(n).value);
const parent=[0x8000000000000000n,0n,0xffffffff3fc00000n,0x7ff8123456789abcn,...Array.from({length:28},(_,i)=>0x3ff0000000000000n+BigInt(i+4)*0x100001n),40n];
const child=[0n,0x8000000000000000n,0xffffffffc0000000n,0x7ff8000012345678n,...Array.from({length:28},(_,i)=>0x4000000000000000n+BigInt(i+4)*0x200003n),97n];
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
  let switches=0;
  for(const [name,expected] of [['parent_before_fork',parent],['child_inherited',parent],['child_checkpoint',child],['child_resumed',child],['parent_resumed',parent]]){
   const pc=sym(name);let reached=false;
   for(let i=0;i<1000;i++){if(vm.run_until_breakpoints(new BigUint64Array([pc,swtch]),100000)){if(vm.read_pc()===swtch){switches++;continue;}reached=true;break;}}
   assert.ok(reached,name);const sampled=Array.from({length:33},(_,i)=>{const error=new Uint8Array(1),value=vm.load_doubleword(sym('observed')+BigInt(i*8),error);assert.equal(error[0],0);return BigInt.asUintN(64,value);});
   assert.deepEqual(sampled,expected,name);console.log('ALL32',JSON.stringify({mode,name,pc:h(pc),switches,raw:sampled.map(h)}));
  }
  assert.ok(switches>0);
  output=output.replaceAll('\r','');for(let i=0;i<1200&&!output.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);}
  assert.match(output,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(output,/usertrap\(\)/);
  console.log('SUMMARY',JSON.stringify({mode,switches,all32PlusFcsrChecks:165,actualGuestReturn:true}));
 }finally{vm?.free();}
}
