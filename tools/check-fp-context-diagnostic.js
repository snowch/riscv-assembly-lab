// Copyright © 2026 Christopher Snow
// Technical negative/positive capability probe; actual guest fork/wait/sleep
// of two controlled roles, not approved learner context activity.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build,execute} from './course-runner.js';
import {readElf} from '../site/course/elf.js';
const source=await readFile(new URL('../tests/fixtures/runtime-fp-lesson-ops/context-probe.s',import.meta.url),'utf8');
const b=await build(source,{id:'source-to-machine',kind:'program',language:'asm'});assert.equal(b.program,source);
const sym=n=>BigInt(readElf(b.elf).symbols.get(n).value);
const r=execute(b.elf,{debugEntry:b.entry});assert.ok(r.paused);
const h=n=>'0x'+BigInt.asUintN(64,n).toString(16).padStart(16,'0');
try{
 const missing=new Uint8Array(1),swtch=r.vm.get_address_of_symbol('swtch',missing);
 assert.equal(missing[0],0);assert.notEqual(swtch,0n);
 const result={};let switches=0;
 for(const name of ['parent_before_fork','child_checkpoint','child_resumed','parent_resumed']){
  const pc=sym(name);
  let reached=false;
  for(let i=0;i<1000;i++){
   if(r.vm.run_until_breakpoints(new BigUint64Array([pc,swtch]),100000)){
    if(r.vm.read_pc()===swtch){switches++;continue;}
    reached=true;break;
   }
  }
  assert.ok(reached,name);
  result[name]=[6,7,28].map(k=>h(r.vm.read_register(k)));
  console.log('CONTEXT',name,JSON.stringify({pc:h(pc),rawFprViaInteger:result[name][0],frm:result[name][1],fflags:result[name][2],observedKernelSwitches:switches}));
 }
 assert.deepEqual(result.parent_before_fork,['0x3ff8000000000000','0x0000000000000001','0x0000000000000008']);
 assert.deepEqual(result.child_checkpoint,['0x4004000000000000','0x0000000000000003','0x0000000000000001']);
 assert.ok(switches>0);
 let serial=r.output.replaceAll('\r','');for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__');i++){r.vm.run_cycles(100000);for(let c;(c=r.vm.get_output())!==0;)if(c!==13)serial+=String.fromCharCode(c);}
 assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(serial,/usertrap\(\)/);
 const parentPreserved=JSON.stringify(result.parent_resumed)===JSON.stringify(result.parent_before_fork);
 const childPreserved=JSON.stringify(result.child_resumed)===JSON.stringify(result.child_checkpoint);
 console.log('SUMMARY',JSON.stringify({actualKernelSwitches:switches,parentPreserved,childPreserved,actualGuestReturn:true,contextQualified:parentPreserved&&childPreserved}));
}finally{r.vm.free();}
