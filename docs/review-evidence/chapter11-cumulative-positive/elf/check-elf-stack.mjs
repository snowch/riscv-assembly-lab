// Copyright © 2026 Christopher Snow
// Positive-only normal ELF load/argv/stack evidence; no faults or access probes.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build,machine,load} from '../../../../tools/course-runner.js';
import {readElf} from '../../../../site/course/elf.js';
import {createXv6} from '../../../../site/xv6-checkpoint.mjs';
import * as runtime from '../../../../site/vendor/runtime/riscv_emu_rust_wasm.js';
import {replaceGuestFile} from '../../../../site/filesystem.js';
const root=new URL('../../../../site/',import.meta.url),original=await readFile(new URL('./lesson.s',import.meta.url),'utf8');
const hash=b=>createHash('sha256').update(b).digest('hex');
const kernel=await load('images/kernel'),disk=await load('images/fs.img'),wasm=await load('vendor/runtime/riscv_emu_rust_wasm_bg.wasm');
assert.equal(hash(original),'82e79291667bc37ccec9fa522060c47385f1686024b1add12e6bf7fdbac93391');assert.equal(hash(kernel),'9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4');assert.equal(hash(wasm),'01759512e75181040300b1980d32f9cdac7f65d59a3da24bb550a128cb219ec1');
const checkpoint={metadata:JSON.parse(await readFile(new URL('images/boot-checkpoint.json',root),'utf8')),bytes:await load('images/boot-checkpoint.bin')};assert.equal(hash(checkpoint.bytes),'262630ac50ceb1c0d7dd720000ac03d2bede0c122420fec3f11d94ae54d9196a');
const h=n=>'0x'+BigInt.asUintN(64,n).toString(16),emit=(event,row)=>console.log(JSON.stringify({event,...row},(_,v)=>typeof v==='bigint'?h(v):v));
const cases=[['starter','0x1122334455667788',false],['marker-zero','0',false],['marker-minus-one','-1',false],['marker-fresh','0x0102030405060708',false],['stack-edit','0x1122334455667788',true]];
const selected=process.argv[2]?cases.filter(c=>c[0]===process.argv[2]):cases;assert.ok(selected.length);
const PAGE=4096n,roundup=n=>(n+PAGE-1n)&~(PAGE-1n),wordBytes=n=>{const a=Buffer.alloc(8);a.writeBigUInt64LE(n);return a;};
for(const [label,marker,edit] of selected)for(const mode of process.env.CHECK_MODE?[process.env.CHECK_MODE]:['cold','restored']){
 let source=original.replace('0x1122334455667788',marker);if(edit)source=source.replace('    mv s0,sp\n','    mv s0,sp\n    addi sp,sp,-16\n').replace('inspect_result:\n','inspect_result:\n    addi sp,sp,16\n');if(label==='starter')assert.equal(source,original);
 const b=await build(source,{id:'source-to-machine',kind:'program',language:'asm'});assert.equal(b.program,source);
 const elf=readElf(b.elf),sym=n=>BigInt(elf.symbols.get(n).value),entry=BigInt(elf.entry),markerAddress=sym('marker'),result=sym('inspect_result');assert.equal(entry,sym('_start'));
 const segs=[];for(let i=0;i<elf.view.getUint16(56,true);i++){const at=Number(elf.view.getBigUint64(32,true))+i*elf.view.getUint16(54,true);if(elf.view.getUint32(at,true)!==1)continue;segs.push({start:elf.view.getBigUint64(at+16,true),fileOffset:elf.view.getBigUint64(at+8,true),fileSize:elf.view.getBigUint64(at+32,true),memorySize:elf.view.getBigUint64(at+40,true),elfFlags:elf.view.getUint32(at+4,true)});}
 assert.ok(segs.length>0&&segs.every(s=>s.fileSize<=s.memorySize));const segmentEnd=roundup(segs.reduce((m,s)=>s.start+s.memorySize>m?s.start+s.memorySize:m,0n));
 const meta={label,mode,sourceSHA256:hash(source),elfSHA256:hash(b.elf),kernelSHA256:hash(kernel),wasmSHA256:hash(wasm),diskSHA256:hash(disk),runDiskSHA256:hash(replaceGuestFile(disk,'workbench',b.elf)),checkpointSHA256:hash(checkpoint.bytes),checkpointMetadataSHA256:hash(await readFile(new URL('images/boot-checkpoint.json',root))),entry,markerAddress,result,segments:segs};emit('begin',meta);
 let vm,output='';try{
  if(mode==='cold')vm=machine(b.elf);else{const r=await createXv6(runtime,{kernel,disk,runtimeBytes:wasm,checkpoint,runDisk:replaceGuestFile(disk,'workbench',b.elf)});assert.ok(r.restored);vm=r.vm;}
  const reg=i=>BigInt.asUintN(64,vm.read_register(i)),mem=a=>{const error=new Uint8Array(1),v=vm.load_doubleword(a,error);assert.equal(error[0],0,'mapped expected read');return BigInt.asUintN(64,v);};
  const symbol=name=>{const e=new Uint8Array(1),v=vm.get_address_of_symbol(name,e);assert.equal(e[0],0,name);return v;};
  assert.equal(symbol('exec'),0x80007cb8n);assert.equal(symbol('exit'),0x80003cdan);
  const commit=0x8000802en;let sent=false,reached=false;for(let i=0;i<1000;i++){
   if(sent&&vm.run_until_breakpoints(new BigUint64Array([commit]),100000)){reached=true;break;}
   if(!sent)vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)output+=String.fromCharCode(c);
   if(!sent&&output.endsWith('$ ')){for(const v of new TextEncoder().encode('workbench; echo __COURSE_DONE__\n'))vm.put_input(v);sent=true;}}
  assert.ok(sent&&reached);assert.equal(vm.read_pc(),commit);
  // At exact linked exec commit after assigning p->pagetable, p->sz, epc, sp,
  // before argc is returned through the original syscall path. Only the user
  // program's declared load ranges and one known user stack page are observed.
  const proc=reg(22),tf=mem(proc+88n),pt=mem(proc+80n),size=mem(proc+72n),pid=Number(mem(proc+56n)&0xffffffffn);
  assert.equal(wordBytes(mem(proc+608n)).toString(),'workbenc');assert.equal(wordBytes(mem(proc+616n))[0],104);assert.ok(pid>0);assert.equal(mem(tf+24n),entry);
  const stackTop=size,stackBase=size-PAGE,initialSP=mem(tf+48n);assert.equal(size,segmentEnd+2n*PAGE);assert.ok(initialSP>=stackBase&&initialSP<stackTop&&initialSP%16n===0n);assert.equal(mem(tf+120n),initialSP);
  // Read actual final leaf permission bits only for the approved positive mapped
  // pages; do not inspect guard/unrelated mappings or record physical pointers.
  const permissions=va=>{let table=pt;for(let level=2;level>0;level--){const pte=mem(table+8n*((va>>BigInt(12+9*level))&511n));assert.equal(pte&15n,1n);table=(pte>>10n)<<12n;}const pte=mem(table+8n*((va>>12n)&511n));const flags=Number(pte&31n);assert.ok((flags&17)===17);return flags;};
  const mapped=[];for(const seg of segs){for(let v=seg.start;v<seg.start+seg.memorySize;v+=PAGE)mapped.push({page:v,flags:permissions(v),declaredElfFlags:seg.elfFlags});}const stackFlags=permissions(stackBase);
  // Expected permissions are the pinned xv6 loader's own normal mapping policy
  // from uvmalloc(), not inferred from ELF p_flags. No access/fault test here.
  assert.ok(mapped.every(p=>(p.flags&17)===17));assert.ok((stackFlags&17)===17);
  const argcBefore=reg(9);assert.equal(argcBefore,1n);emit('actual-loader-commit',{label,mode,pc:commit,pid,entryFromTrapframe:mem(tf+24n),initialSP,argvFromTrapframe:mem(tf+120n),argcBeforeReturn:argcBefore,programMappedPages:mapped,stackBase,stackTop,stackFlags});
  const stop=pc=>{for(let i=0;i<200;i++)if(vm.run_until_breakpoints(new BigUint64Array([pc]),100000)){assert.equal(vm.read_pc(),pc);return;}assert.fail('bounded missing '+h(pc));};
  stop(entry);assert.equal(reg(2),initialSP);assert.equal(reg(10),argcBefore);assert.equal(reg(11),initialSP);const argv=reg(11),argv0=mem(argv),terminator=mem(argv+8n);assert.equal(terminator,0n);assert.ok(argv0>=stackBase&&argv0+16n<=stackTop);
  const argument=Buffer.concat([wordBytes(mem(argv0)),wordBytes(mem(argv0+8n))]),nul=argument.indexOf(0);assert.equal(nul,9);assert.equal(argument.subarray(0,nul).toString(),'workbench');
  emit('actual-entry',{label,mode,pc:entry,sp:reg(2),a0Argc:reg(10),a1Argv:argv,argv0,argvTerminator:terminator,argv0Hex:argument.subarray(0,nul+1).toString('hex')});
  stop(result);const expected=BigInt.asUintN(64,BigInt(marker));assert.equal(reg(8),initialSP);assert.equal(reg(9),argcBefore);assert.equal(reg(18),argv);assert.equal(reg(19),0n);assert.equal(reg(2),initialSP-(edit?16n:0n));assert.equal(reg(7),expected);assert.equal(mem(markerAddress),expected);
  emit('actual-result',{label,mode,pc:result,sp:reg(2),s0:reg(8),s1:reg(9),s2:reg(18),s3:reg(19),t2:reg(7),markerBytesHex:wordBytes(mem(markerAddress)).toString('hex')});
  if(edit){vm.run_cycles(1);assert.equal(vm.read_pc(),result+4n);assert.equal(reg(2),initialSP);emit('actual-restored-sp',{label,mode,pc:vm.read_pc(),sp:reg(2)});}
  stop(0x80003cdan);assert.equal(reg(10),0n);emit('actual-exit',{label,mode,pc:vm.read_pc(),status:0});
  output=output.replaceAll('\r','');for(let i=0;i<1000&&!output.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);}assert.match(output,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(output,/usertrap\(\)/);assert.equal(output.split('workbench; echo __COURSE_DONE__\n')[1].split('__COURSE_DONE__')[0],'');emit('summary',{label,mode,pid,actualSerialHex:'',actualGuestReturn:true});
 }finally{vm?.free();}
}
