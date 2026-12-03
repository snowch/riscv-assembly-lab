// Copyright © 2026 Christopher Snow
// Direct architectural FPR API, real user context plus actual kernel suppression.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build,execute} from './course-runner.js';
import {readElf} from '../site/course/elf.js';
import {WasmRiscv} from '../site/vendor/runtime/riscv_emu_rust_wasm.js';
const source=await readFile(new URL('../tests/fixtures/runtime-fp-context/direct-context.s',import.meta.url),'utf8');
assert.doesNotMatch(source,/\bfmv\.x\.|\bfs[wd]\b|\bcsrr\b|\bsample\b/);
const b=await build(source,{id:'source-to-machine',kind:'program',language:'asm'});
assert.equal(b.program,source);
const sym=n=>BigInt(readElf(b.elf).symbols.get(n).value);
const parent=[0x8000000000000000n,0n,0xffffffff3fc00000n,0x7ff8123456789abcn,...Array.from({length:28},(_,i)=>0x3ff0000000000000n+BigInt(i+4)*0x100001n)];
const child=[0n,0x8000000000000000n,0xffffffffc0000000n,0x7ff8000012345678n,...Array.from({length:28},(_,i)=>0x4000000000000000n+BigInt(i+4)*0x200003n)];
const h=n=>'0x'+BigInt.asUintN(64,n).toString(16).padStart(16,'0');
let vm=WasmRiscv.new();
try{assert.ok(vm.read_user_fp_state() instanceof BigUint64Array);assert.equal(vm.read_user_fp_state().length,0);}finally{vm.free();}
const r=execute(b.elf,{debugEntry:b.entry});assert.ok(r.paused);vm=r.vm;
try{
 const missing=new Uint8Array(1),swtch=vm.get_address_of_symbol('swtch',missing);assert.equal(missing[0],0);
 let suppressed=0;const spaces={};
 for(const [name,expected,fcsr,role] of [['parent_before_fork',parent,40n,'parent'],['child_inherited',parent,40n,'child'],['child_checkpoint',child,97n,'child'],['child_resumed',child,97n,'child'],['parent_resumed',parent,40n,'parent']]){
  const pc=sym(name);let reached=false;
  for(let i=0;i<1000;i++){if(vm.run_until_breakpoints(new BigUint64Array([pc,swtch]),100000)){if(vm.read_pc()===swtch){assert.equal(vm.read_user_fp_state().length,0,'kernel cannot expose retained physical user FP context');suppressed++;continue;}reached=true;break;}}
  assert.ok(reached,name);
  const raw=vm.read_user_fp_state();assert.ok(raw instanceof BigUint64Array);assert.equal(raw.length,35);
  assert.deepEqual(vm.read_user_fp_state(),raw,'same PC read is stable and read-only');assert.equal(vm.read_pc(),pc);
  assert.ok(raw[0]>=1n&&raw[0]<=3n);assert.equal(raw[1],fcsr);assert.deepEqual(Array.from(raw.slice(3)),expected);
  if(spaces[role])assert.equal(raw[2],spaces[role]);else spaces[role]=raw[2];
  console.log('DIRECT',JSON.stringify({name,pc:h(pc),fs:Number(raw[0]),fcsr:h(raw[1]),addressSpace:h(raw[2]),raw:Array.from(raw.slice(3),h),suppressedKernelReads:suppressed}));
 }
 assert.notEqual(spaces.parent,spaces.child);assert.ok(suppressed>0);
 let serial=r.output.replaceAll('\r','');for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__\n');i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)serial+=String.fromCharCode(c);}
 assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__\n/);assert.doesNotMatch(serial,/usertrap\(\)/);
 console.log('SUMMARY',JSON.stringify({actualDirectFprFcsrChecks:165,suppressedKernelReads:suppressed,distinctActualAddressSpaces:true,actualGuestReturn:true}));
}finally{vm.free();}
