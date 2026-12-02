// Copyright © 2026 Christopher Snow
// Read-only technical trace of ordinary xv6 write, using exact pinned executable.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build,execute,load} from '../../../../tools/course-runner.js';
import {readElf} from '../../../../site/course/elf.js';
import {createXv6} from '../../../../site/xv6-checkpoint.mjs';
import * as runtime from '../../../../site/vendor/runtime/riscv_emu_rust_wasm.js';
import {replaceGuestFile} from '../../../../site/filesystem.js';
const root=new URL('../../../../site/',import.meta.url), original=await readFile(new URL('./lesson.s',import.meta.url),'utf8');
const hash=b=>createHash('sha256').update(b).digest('hex');
const kernel=await load('images/kernel'),disk=await load('images/fs.img'),wasm=await load('vendor/runtime/riscv_emu_rust_wasm_bg.wasm');
assert.equal(hash(original),'efde1bd011602a2a098518b1f26b6c3cac129ecd59ffafa4005dc1ff33c0ee93');
assert.equal(hash(kernel),'9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4');
assert.equal(hash(wasm),'01759512e75181040300b1980d32f9cdac7f65d59a3da24bb550a128cb219ec1');
const checkpoint={metadata:JSON.parse(await readFile(new URL('images/boot-checkpoint.json',root),'utf8')),bytes:await load('images/boot-checkpoint.bin')};
assert.equal(hash(checkpoint.bytes),'262630ac50ceb1c0d7dd720000ac03d2bede0c122420fec3f11d94ae54d9196a');
const h=n=>'0x'+BigInt.asUintN(64,n).toString(16), emit=(event,row)=>console.log(JSON.stringify({event,...row},(_,v)=>typeof v==='bigint'?h(v):v));
const cases=[['starter','Hi\\n',3,1,3,'Hi\n'],['fresh-text','A\\n',2,1,2,'A\n'],['zero-length','Hi\\n',0,1,0,''],['invalid-fd','Hi\\n',3,-1,-1,''],['short-length','Hi\\n',1,1,1,'H']];
const selected=process.argv[2]?cases.filter(c=>c[0]===process.argv[2]):cases;assert.ok(selected.length);
for(const [label,msg,length,fd,ret,wanted] of selected)for(const mode of process.env.CHECK_MODE?[process.env.CHECK_MODE]:['cold','restored']){
 const source=original.replace('Hi\\n',msg).replace('li a0,1','li a0,'+fd).replace('li a2,3','li a2,'+length);
 if(label==='starter')assert.equal(source,original);
 const b=await build(source,{id:'source-to-machine',kind:'program',language:'asm'});assert.equal(b.program,source);
 const elf=readElf(b.elf),sym=n=>BigInt(elf.symbols.get(n).value),call=sym('call_write'),after=sym('after_write'),result=sym('inspect_result'),addr=sym('msg');
 assert.equal(after,call+4n);assert.equal(elf.view.getUint32(elf.offset(Number(call)),true),0x73);
 const meta={label,mode,sourceSHA256:hash(source),elfSHA256:hash(b.elf),kernelSHA256:hash(kernel),wasmSHA256:hash(wasm),diskSHA256:hash(disk),runDiskSHA256:hash(replaceGuestFile(disk,'workbench',b.elf)),checkpointSHA256:hash(checkpoint.bytes),checkpointMetadataSHA256:hash(await readFile(new URL('images/boot-checkpoint.json',root))),call,after,result,addr,length,fd,expectedResult:ret};emit('begin',meta);
 let vm,output='';
 try{
  if(mode==='cold'){const run=execute(b.elf,{debugEntry:b.entry});assert.ok(run.paused);vm=run.vm;output=run.output;}
  else{const run=await createXv6(runtime,{kernel,disk,runtimeBytes:wasm,checkpoint,runDisk:replaceGuestFile(disk,'workbench',b.elf)});assert.ok(run.restored);vm=run.vm;let sent=false;
   for(let i=0;i<1000;i++){if(sent&&vm.run_until_breakpoints(new BigUint64Array([BigInt(b.entry)]),100000))break;if(!sent)vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);if(!sent&&output.endsWith('$ ')){for(const v of new TextEncoder().encode('workbench; echo __COURSE_DONE__\n'))vm.put_input(v);sent=true;}}
   assert.equal(vm.read_pc(),BigInt(b.entry));}
  const reg=i=>BigInt.asUintN(64,vm.read_register(i)), signed=n=>BigInt.asIntN(64,n), mem=a=>{const e=new Uint8Array(1),v=vm.load_doubleword(a,e);assert.equal(e[0],0);return BigInt.asUintN(64,v);};
  const ksym=name=>{const e=new Uint8Array(1),v=vm.get_address_of_symbol(name,e);assert.equal(e[0],0,name);return v;};
  const usertrap=ksym('usertrap'),syscall=ksym('syscall'),handler=ksym('sys_write'),filewrite=ksym('filewrite'),exit=ksym('exit');
  assert.equal(usertrap,0x800047f2n);assert.equal(syscall,0x80004ce6n);assert.equal(handler,0x8000834en);assert.equal(filewrite,0x80007868n);assert.equal(exit,0x80003cdan);
  // Exact linked anchors in kernel-anchors.log (guarded by kernel hash):
  // sstatus read -> SPP check; saved sepc/scause; syscall table target; saved result;
  // sepc restored; trampoline maps to MAXVA-PGSIZE and sret offset 0x10e.
  const statusPC=0x80004800n,capture=0x80004836n,dispatch=0x80004d1en,stored=0x80004d2an,returnPC=0x800044f6n,sret=0x3ffffff10en,cpus=0x800282a0n;
  const pid=p=>Number(mem(p+56n)&0xffffffffn),currentProc=()=>mem(cpus+reg(4)*128n);
  const trace=[];const stop=pc=>{for(let i=0;i<200;i++)if(vm.run_until_breakpoints(new BigUint64Array([pc]),100000)){assert.equal(vm.read_pc(),pc);return;}assert.fail('bounded missing '+h(pc));};
  const record=(stage,pc,row={})=>trace.push({stage,pc,...row});
  stop(call);for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);
  const args=[reg(10),reg(11),reg(12),reg(17)];assert.deepEqual(args,[BigInt.asUintN(64,BigInt(fd)),addr,BigInt(length),16n]);record('user-before-ecall',call,{args});
  stop(statusPC);const status=reg(15);assert.equal(status&0x100n,0n);record('kernel-sstatus-read',statusPC,{sstatus:status,previousPrivilegeUser:true});
  stop(capture);const proc=reg(9),tf=reg(14),pidActual=pid(proc);assert.ok(pidActual>0);assert.equal(reg(4),0n);assert.equal(reg(15),call);assert.equal(reg(12),8n);assert.equal(mem(proc+88n),tf);assert.equal(mem(tf+24n),call);
  assert.deepEqual([112n,120n,128n,168n].map(x=>mem(tf+x)),args);record('actual-user-trap',capture,{hart:0,pid:pidActual,cause:reg(12),savedPC:mem(tf+24n),savedArgs:[112n,120n,128n,168n].map(x=>mem(tf+x))});
  stop(syscall);assert.equal(currentProc(),proc);assert.equal(mem(tf+24n),after);record('syscall-dispatch-entry',syscall,{pid:pidActual,advancedPC:mem(tf+24n)});
  stop(dispatch);assert.equal(reg(13),16n);assert.equal(reg(14),handler);record('actual-table-dispatch',dispatch,{pid:pidActual,service:reg(13),target:reg(14)});
  stop(handler);assert.equal(currentProc(),proc);assert.equal(reg(1),0x80004d20n);record('actual-sys-write',handler,{pid:pidActual});
  let filewriteSeen=false;
  for(let i=0;i<200;i++)if(vm.run_until_breakpoints(new BigUint64Array([filewrite,stored]),100000)){
   if(vm.read_pc()===filewrite){assert.equal(currentProc(),proc);assert.equal(reg(11),addr);assert.equal(reg(12),BigInt(length));filewriteSeen=true;record('actual-filewrite',filewrite,{pid:pidActual,address:reg(11),length:reg(12)});continue;}
   assert.equal(vm.read_pc(),stored);break;}
  assert.equal(vm.read_pc(),stored);assert.equal(filewriteSeen,fd===1);assert.equal(signed(reg(10)),BigInt(ret));assert.equal(signed(mem(tf+112n)),BigInt(ret));assert.equal(mem(tf+24n),after);record('actual-stored-return',stored,{pid:pidActual,result:signed(mem(tf+112n)),savedPC:mem(tf+24n),filewriteSeen});
  stop(returnPC);assert.equal(currentProc(),proc);assert.equal(reg(15),after);record('kernel-sepc-restored',returnPC,{pid:pidActual,restoredPC:reg(15)});
  stop(sret);assert.equal(signed(reg(10)),BigInt(ret));record('actual-sret-instruction',sret,{returnValue:signed(reg(10))});
  stop(after);assert.equal(signed(reg(10)),BigInt(ret));record('actual-user-return',after,{a0:signed(reg(10))});
  stop(result);assert.equal(signed(reg(8)),BigInt(ret));const serial=[];for(let c;(c=vm.get_output())!==0;)serial.push(c);const actual=Buffer.from(serial).toString();assert.equal(actual.replaceAll('\r',''),wanted);record('actual-result',result,{s0:signed(reg(8)),serialHex:Buffer.from(serial).toString('hex')});
  stop(exit);assert.equal(currentProc(),proc);assert.equal(reg(10),0n);record('actual-exit',exit,{pid:pidActual,status:0});
  output=output.replaceAll('\r','');for(let i=0;i<1000&&!output.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);}assert.match(output,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(output,/usertrap\(\)/);
  emit('trace',{label,mode,trace,pid:pidActual,actualResult:ret,actualSerialHex:Buffer.from(serial).toString('hex'),actualGuestReturn:true});
 }finally{vm?.free();}
}
