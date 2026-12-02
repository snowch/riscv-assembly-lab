// Copyright © 2026 Christopher Snow
// Read-only technical replay against exact published kernel; no guest instrumentation.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build,execute,load} from '../../../tools/course-runner.js';
import {readElf} from '../../../site/course/elf.js';
import {createXv6} from '../../../site/xv6-checkpoint.mjs';
import * as runtime from '../../../site/vendor/runtime/riscv_emu_rust_wasm.js';
import {replaceGuestFile} from '../../../site/filesystem.js';
const root=new URL('../../../site/',import.meta.url), original=await readFile(new URL('./lesson.s',import.meta.url),'utf8');
const hash=b=>createHash('sha256').update(b).digest('hex');
const kernel=await load('images/kernel'),disk=await load('images/fs.img'),wasm=await load('vendor/runtime/riscv_emu_rust_wasm_bg.wasm');
assert.equal(hash(kernel),'4a0a1555faa8160bf5e445cbb95af73d6cff28f1a45257db98e30417dc4507af');
assert.equal(hash(wasm),'cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976');
const checkpoint={metadata:JSON.parse(await readFile(new URL('images/boot-checkpoint.json',root),'utf8')),bytes:await load('images/boot-checkpoint.bin')};
assert.equal(hash(checkpoint.bytes),'c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86');
const h=n=>'0x'+BigInt.asUintN(64,n).toString(16), emit=(event,row)=>console.log(JSON.stringify({event,...row},(_,v)=>typeof v==='bigint'?h(v):v));
const cases=[['starter',1048576,3,7],['fresh-limit',2097152,3,7],['fresh-multipliers',1048576,5,11],['small-smoke',8,3,7]];
const selected=process.argv[2]?cases.filter(c=>c[0]===process.argv[2]):cases;
assert.ok(selected.length);
for(const [label,n,mp,mc] of selected) for(const mode of process.env.CHECK_MODE?[process.env.CHECK_MODE]:['cold','restored']){
 const source=original.replace('li s4,1048576','li s4,'+n).replace('li s5,3','li s5,'+mp).replace('li s5,7','li s5,'+mc);
 if(label==='starter')assert.equal(source,original);
 const b=await build(source,{id:'source-to-machine',kind:'program',language:'asm'});assert.equal(b.program,source);
 const syms=readElf(b.elf).symbols, sym=name=>BigInt(syms.get(name).value), loop=sym('work_loop'), done=sym('work_done'), result=sym('inspect_result');
 emit('begin',{label,mode,sourceSHA256:hash(source),elfSHA256:hash(b.elf),kernelSHA256:hash(kernel),wasmSHA256:hash(wasm),loop,done,result,n,mp,mc});
 let vm,output='';
 try{
  if(mode==='cold'){const r=execute(b.elf,{debugEntry:b.entry});assert.ok(r.paused);vm=r.vm;output=r.output;}
  else{const r=await createXv6(runtime,{kernel,disk,runtimeBytes:wasm,checkpoint,runDisk:replaceGuestFile(disk,'workbench',b.elf)});assert.ok(r.restored);vm=r.vm;let sent=false;
   for(let i=0;i<1000;i++){if(sent&&vm.run_until_breakpoints(new BigUint64Array([BigInt(b.entry)]),100000))break;if(!sent)vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);if(!sent&&output.endsWith('$ ')){for(const v of new TextEncoder().encode('workbench; echo __COURSE_DONE__\n'))vm.put_input(v);sent=true;}}
   assert.equal(vm.read_pc(),BigInt(b.entry));}
  const reg=i=>BigInt.asUintN(64,vm.read_register(i));
  const mem=a=>{const e=new Uint8Array(1),v=vm.load_doubleword(a,e);assert.equal(e[0],0,'mapped read '+h(a));return BigInt.asUintN(64,v);};
  const ksym=name=>{const e=new Uint8Array(1),v=vm.get_address_of_symbol(name,e);assert.equal(e[0],0,name);return v;};
  const trap=ksym('usertrap'),sw=ksym('swtch'),yieldPc=ksym('yield'),timerVec=ksym('timervec'),exit=ksym('exit'),cpus=0x8002a2a0n;
  // Exact kernel disassembly anchors: actual csrr a2,scause at +0x34;
  // saved sepc already written to trapframe, a2 populated at +0x38.
  assert.equal(trap,0x800040een);assert.equal(sw,0x80003d10n);assert.equal(yieldPc,0x80003972n);assert.equal(timerVec,0x800086f0n);assert.equal(exit,0x8000365cn);assert.equal(cpus,0x8002a2a0n);
  const capture=0x80004126n, timerReturn=0x800041fcn, offReturn=0x80003602n,onReturn=0x80003568n;
  const pending=new Map(), roles=new Map(), completed=new Map(),exits=new Map(),qualified=[];let active=null,outgoing=null,waitSeen=false,lastTrap=null,events=0,timerEntries=0,timerInLoop=0,resumes=0,samePid=0,steps=0;
  const pid=p=>Number(mem(p+56n)&0xffffffffn), rv=()=>({s0:reg(8),s1:reg(9),s2:reg(18),s3:reg(19),s4:reg(20),s5:reg(21),s6:reg(22)}), checkRegs=(x,y)=>{for(const k of Object.keys(x))assert.equal(y[k],x[k],k+' continuity');};
  const add=(event,row)=>emit(event,{label,mode,seq:++events,...row});
  const role=(p,r)=>{assert.ok(r.s6===0n||r.s6===1n);const q=Number(r.s6);if(roles.has(q))assert.equal(roles.get(q),p);else roles.set(q,p);return q;};
  // Actual user trap-frame offsets from the pinned proc.h and linked accesses.
  const trapRegs=t=>({s0:mem(t+96n),s1:mem(t+104n),s2:mem(t+176n),s3:mem(t+184n),s4:mem(t+192n),s5:mem(t+200n),s6:mem(t+208n)});
  while(steps++<4000&&!waitSeen){
   const resume=active!==null?pending.get(active):null;
   const points=[capture,sw,yieldPc,timerVec,exit,done,result];
   if(resume?.scheduled)points.push(resume.savedPC);
   if(!vm.run_until_breakpoints(new BigUint64Array(points),100000))continue;
   const pc=BigInt.asUintN(64,vm.read_pc());
   if(pc===timerVec){timerEntries++;add('machine-timer-vector',{pc,timerEntryCount:timerEntries});continue;}
   if(pc===capture){const p=reg(9),t=reg(14),pidNow=pid(p),savedPC=mem(t+24n),cause=reg(12),state=trapRegs(t);assert.equal(mem(p+88n),t);assert.equal(reg(15),savedPC);assert.equal(reg(4),0n);active=pidNow;lastTrap={pid:pidNow,savedPC,cause,state,syscall:mem(t+168n)};
    if(savedPC>=loop&&savedPC<done&&cause===0x8000000000000001n){assert.ok(!pending.has(pidNow));const r=role(pidNow,state);const multiplier=BigInt(r?mc:mp);assert.ok(state.s0>0n&&state.s0<=BigInt(n));assert.equal(state.s1,(state.s0-(savedPC===loop+4n?1n:0n))*multiplier);assert.ok([loop,loop+4n,loop+8n].includes(savedPC));const e={pid:pidNow,role:r,savedPC,cause,state,scheduled:false,yield:false,switched:false,peer:null,peerBeforeDone:false,timerEntryCount:timerEntries};pending.set(pidNow,e);timerInLoop++;add('timer-user-trap',{pid:pidNow,hart:0,origin:'user',cause,savedPC,state,timerEntryCount:timerEntries});}
    continue;}
   if(pc===yieldPc){const p=mem(cpus+reg(4)*128n),id=pid(p),e=pending.get(id);if(e&&reg(1)===timerReturn){assert.equal(lastTrap?.pid,id);assert.equal(lastTrap?.cause,e.cause);assert.equal(reg(4),0n);e.yield=true;add('timer-yield',{pid:id,hart:0,returnPC:reg(1)});}continue;}
   if(pc===sw){const ra=reg(1);if(ra===offReturn){const p=reg(10)-96n,id=pid(p);assert.equal(mem(cpus+reg(4)*128n),p);const e=pending.get(id),state=Number(mem(p+24n)&0xffffffffn);outgoing={pid:id,state,timer:!!e?.yield,syscall:lastTrap?.pid===id&&lastTrap?.cause===8n?lastTrap.syscall:null};if(e?.yield){assert.equal(state,2);e.switched=true;add('switch-out',{pid:id,hart:0,runnable:true,reason:'observed timer-yield',context:reg(10)});}else add('switch-out-other',{pid:id,hart:0,procState:state,observedSyscall:outgoing.syscall,context:reg(10)});active=null;}
    else if(ra===onReturn){const p=reg(11)-96n,id=pid(p);assert.equal(mem(cpus+reg(4)*128n),p);const state=Number(mem(p+24n)&0xffffffffn);assert.equal(state,3);const prev=outgoing?.pid;active=id;if(outgoing?.timer){const e=pending.get(prev);assert.ok(e?.switched);if(id!==prev){e.peer=id;e.peerBeforeDone=![...completed.values()].some(c=>c.pid===id||c.pid===prev);add('switch-in',{from:prev,to:id,hart:0,context:reg(11),previousRunnable:true,bothWorkNotDone:e.peerBeforeDone});}else{samePid++;add('timer-same-process',{pid:id,hart:0,context:reg(11)});}}else add('switch-in-other',{from:prev??null,to:id,hart:0,context:reg(11)});const e=pending.get(id);if(e?.switched)e.scheduled=true;outgoing=null;}
    else assert.fail('unrecognized swtch call return '+h(ra));continue;}
   if(pc===done){assert.ok(active!==null);const r=rv(),q=role(active,r);assert.equal(r.s0,BigInt(n));assert.equal(r.s1,BigInt(n*(q?mc:mp)));assert.equal(r.s4,BigInt(n));assert.equal(r.s5,BigInt(q?mc:mp));assert.ok(!completed.has(q));completed.set(q,{pid:active,state:r});add('work-done',{pid:active,role:q,pc,state:r});continue;}
   if(pc===result){const r=rv();assert.equal(role(active,r),0);assert.equal(completed.size,2);assert.equal(r.s2,BigInt(completed.get(1).pid));assert.equal(r.s3,r.s2);assert.equal(r.s0,BigInt(n));assert.equal(r.s1,BigInt(n*mp));add('parent-wait-result',{pid:active,pc,state:r,actualChildPid:completed.get(1).pid});waitSeen=true;continue;}
   if(pc===exit){const p=mem(cpus+reg(4)*128n),id=pid(p);if([roles.get(0),roles.get(1)].includes(id)){assert.equal(reg(10),0n);exits.set(id,reg(10));add('exit-call',{pid:id,status:reg(10),pc});}continue;}
   if(resume?.scheduled&&pc===resume.savedPC){assert.equal(active,resume.pid);const state=rv();checkRegs(resume.state,state);resumes++;add('actual-resume',{pid:active,role:resume.role,pc,state,peer:resume.peer});if(resume.peer!==null&&resume.peerBeforeDone)qualified.push({out:active,peer:resume.peer});pending.delete(active);continue;}
   assert.fail('unidentified checkpoint '+h(pc));
  }
  assert.ok(waitSeen,'bounded loop did not reach parent result');assert.equal(completed.size,2);assert.ok(exits.has(roles.get(1)),'actual child exit call');
  assert.equal(pending.size,0);const peerSwitches=qualified.filter(e=>[roles.get(0),roles.get(1)].includes(e.peer)&&e.peer!==e.out).length;
  // Observe the actual parent exit, then normal shell command completion.
  assert.ok(vm.run_until_breakpoints(new BigUint64Array([exit]),100000));assert.equal(vm.read_pc(),exit);assert.equal(pid(mem(cpus+reg(4)*128n)),roles.get(0));assert.equal(reg(10),0n);add('exit-call',{pid:roles.get(0),status:reg(10),pc:exit});
  output=output.replaceAll('\r','');for(let i=0;i<1000&&!output.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);}assert.match(output,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(output,/usertrap\(\)/);
  assert.equal(roles.size,2);assert.notEqual(roles.get(0),roles.get(1));emit('summary',{label,mode,events,timerEntries,timerInLoop,resumes,samePid,peerSwitches,qualifiedPreemption:peerSwitches>0,parentsAndChild:[roles.get(0),roles.get(1)],actualGuestReturn:true,boundedChunks:steps});
  if(n>8)assert.ok(peerSwitches>0,'No timer-driven switch captured in this run');
 }finally{vm?.free();}
}
