// Copyright © 2026 Christopher Snow
// Persistent actual pinned bare-metal MTIP level, trap, and bounded retry regression.
// Technical complete source/linker files; no generated learner code.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {assets,factories} from '../tools/course-runner.js';
import {readElf} from '../site/course/elf.js';
import {WasmRiscv} from '../site/vendor/runtime/riscv_emu_rust_wasm.js';
const base=new URL('./fixtures/runtime-baremetal-qualification/',import.meta.url);
const source=(unit,file='lesson.s')=>readFile(new URL(unit+'/'+file,base),'utf8');
async function machine(unit,program){
 const script=await source(unit,'lab.ld'),report=[],log=x=>report.push(x),opts={noInitialRun:true,print:log,printErr:log};
 const as=await factories.as({...opts,wasmBinary:assets.as});
 as.FS.writeFile('lesson.s',program);
 assert.equal(as.callMain(['-march=rv64ima_zicsr_zifencei','-mabi=lp64','-mno-relax','-g','lesson.s','-o','lesson.o']),0,report.join('\n'));
 const ld=await factories.ld({...opts,wasmBinary:assets.ld});ld.FS.writeFile('lesson.o',as.FS.readFile('lesson.o'));ld.FS.writeFile('lab.ld',script);
 assert.equal(ld.callMain(['--no-relax','-T','lab.ld','lesson.o','-o','lab.elf']),0,report.join('\n'));
 const elf=ld.FS.readFile('lab.elf').slice(),p=readElf(elf),sym=n=>BigInt(p.symbols.get(n).value);
 assert.equal(p.entry,0x80000000);assert.equal(p.view.getUint32(48,true)&7,0);
 const vm=WasmRiscv.new();vm.setup_program(elf);assert.equal(vm.read_pc(),sym('_start'));
 const reg=i=>BigInt.asUintN(64,vm.read_register(i));
 const read=a=>{const err=new Uint8Array(1),v=vm.load_doubleword(a,err);assert.equal(err[0],0);return BigInt.asUintN(64,v);};
 const go=addresses=>{for(let i=0;i<30;i++)if(vm.run_until_breakpoints(new BigUint64Array(addresses),100000))return vm.read_pc();throw Error('actual linked checkpoint not reached');};
 return {vm,sym,reg,read,go};
}
test('actual MTIP CSR level, disabled delivery and split/RV64 compare',async()=>{
 const unit='timer-pending-state',base=await source(unit);
 for(const p of [base,base.replace('    sd zero,0(t1)','    li t4,1\n    sd t4,0(t1)')]){
  const {vm,sym,reg,read,go}=await machine(unit,p);
  try{
   assert.equal(go([sym('inspect_result')]),sym('inspect_result'));
   assert.deepEqual([8,9,18,19,20,21,22].map(i=>Boolean(reg(i)&0x80n)),[true,false,true,true,false,true,false]);
   assert.equal(reg(12)&8n,0n);assert.equal(reg(13)&0x80n,0x80n);
   assert.ok(reg(14)>reg(15));assert.equal(reg(16)>>32n,0xffffffffn);
   assert.equal(reg(25),reg(23));assert.ok(reg(24)>=reg(23));assert.equal(reg(26)&0x80n,0n);
   assert.equal(read(0x02004000n),2n**64n-1n);
  }finally{vm.free();}
 }
});
test('actual timer handler saved t2, corrected omission and actual mret without reentry',async()=>{
 const unit='trap-save-restore',canonical=await source(unit),fault=await source(unit,'lesson-omit-restore.s');
 for(const [p,expect] of [[canonical,8n],[fault,2n**64n-1n]]){
  const {vm,sym,reg,read,go}=await machine(unit,p);
  try{
   assert.equal(go([sym('handler')]),sym('handler'));
   vm.run_cycles(5);assert.equal(read(reg(2)+16n),8n);
   const mret=sym('park')-4n;assert.equal(go([mret]),mret);
   assert.equal(reg(9),0x8000000000000007n);const resumed=reg(18);
   assert.equal(reg(7),expect);assert.equal(read(0x02004000n),2n**64n-1n);
   vm.run_cycles(1);assert.equal(vm.read_pc(),resumed);
   assert.equal(go([sym('inspect_result')]),sym('inspect_result'));
   assert.equal(reg(8),1n);assert.equal(reg(5),0x1234n);assert.equal(reg(6),0x5678n);
   assert.equal(reg(7),expect);assert.equal(reg(2),sym('stack_top'));
  }finally{vm.free();}
 }
});
test('actual count, bounded stalled source and fresh recovery without extra IRQ',async()=>{
 const unit='uart-timer-counter',canonical=await source(unit),fault=await source(unit,'lesson-repair-exercise.s');
 for(const [p,count,stalled] of [[canonical,3,false],[fault,8,true],[canonical.replace('COUNT,3','COUNT,1'),1,false],[canonical.replace('COUNT,3','COUNT,0'),0,false]]){
  const {vm,sym,reg,go}=await machine(unit,p);let hits=0;
  try{
   let pc;
   for(let i=0;i<(stalled?8:12);i++){pc=go([sym('handler'),sym('inspect_result')]);if(pc===sym('inspect_result'))break;hits++;}
   assert.equal(hits,count);
   if(stalled){assert.notEqual(pc,sym('inspect_result'));assert.equal(reg(8),0n);assert.equal(reg(9),0n);continue;}
   assert.equal(pc,sym('inspect_result'));assert.equal(reg(8),BigInt(count));assert.equal(reg(9),BigInt(count));
   assert.equal(vm.run_until_breakpoints(new BigUint64Array([sym('handler')]),100000),false);
   const serial=[];for(let c;(c=vm.get_output())!==0;)serial.push(c);
   assert.equal(Buffer.from(serial).toString(),Array.from({length:count},(_,i)=>i+1+'\n').join(''));
  }finally{vm.free();}
 }
});
test('bounded actual single-hart LR/SC regression, no multi-hart claim',async()=>{
 const unit='single-hart-lr-regression',base=await source(unit);
 for(const v of [0,7,-1]){
  const {vm,sym,reg,read,go}=await machine(unit,base.replace('counter: .dword 0','counter: .dword '+v));
  try{
   assert.equal(go([sym('inspect_result')]),sym('inspect_result'));
   const old=BigInt.asUintN(64,BigInt(v)),next=BigInt.asUintN(64,old+1n);
   assert.deepEqual([reg(8),reg(7),reg(28),reg(29),reg(30),read(sym('counter'))],[0n,old,next,0n,next,next]);
  }finally{vm.free();}
 }
});
