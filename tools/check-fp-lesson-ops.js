// Copyright © 2026 Christopher Snow
// #97/#84 stage 3: exact lesson-source technical qualification plus bounded
// scalar conformance vectors. No product/learner source or direct FPR UI.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {build,execute} from './course-runner.js';
import {readElf} from '../site/course/elf.js';
import {observedBytes,resolveBreakpoints} from '../site/course/debugging.js';
import {registerIndex} from '../site/course/model.js';
import * as runtime from '../site/vendor/runtime/riscv_emu_rust_wasm.js';
import {createXv6} from '../site/xv6-checkpoint.mjs';
import {replaceGuestFile} from '../site/filesystem.js';
const base=new URL('../site/',import.meta.url);
const readAsset=async n=>new Uint8Array(await readFile(new URL(n,base)));
const kernel=await readAsset('images/kernel'),disk=await readAsset('images/fs.img'),runtimeBytes=await readAsset('vendor/runtime/riscv_emu_rust_wasm_bg.wasm');
const checkpoint={metadata:JSON.parse(await readFile(new URL('images/boot-checkpoint.json',base),'utf8')),bytes:await readAsset('images/boot-checkpoint.bin')};
async function executeRestored(elf,debugEntry){
 const machine=await createXv6(runtime,{kernel,disk,runtimeBytes,checkpoint,runDisk:replaceGuestFile(disk,'workbench',elf)});
 assert.ok(machine.restored,'actual checkpoint restored');
 const vm=machine.vm;let output='',sent=false;
 try{for(let i=0;i<1200;i++){
  if(sent){if(vm.run_until_breakpoints(new BigUint64Array([BigInt(debugEntry)]),100000))return {vm,output,paused:true};}
  else vm.run_cycles(100000);
  for(let c;(c=vm.get_output())!==0;)if(c!==13)output+=String.fromCharCode(c);
  if(!sent&&output.endsWith('$ ')){for(const b of new TextEncoder().encode('workbench; echo __COURSE_DONE__\n'))vm.put_input(b);sent=true;}
 }
 throw new Error('Did not reach checkpoint '+output.slice(-400));}catch(e){vm.free();throw e;}
}

const folder=new URL('../tests/fixtures/runtime-fp-lesson-ops/',import.meta.url);
const load=name=>readFile(new URL(name,folder),'utf8');
const hash=x=>createHash('sha256').update(x).digest('hex');
const u=x=>BigInt.asUintN(64,BigInt(x)),hex=x=>'0x'+u(x).toString(16).padStart(16,'0');
const raw=(x,n)=>Array.from({length:n},(_,i)=>Number((u(x)>>BigInt(i*8))&255n));
const box=x=>0xffffffff00000000n|x, signed32=x=>u(BigInt.asIntN(32,x));
const lesson={id:'source-to-machine',kind:'program',language:'asm'};
const qemu=process.env.RISCV_QEMU??'qemu-riscv64',expectOnly=process.argv.includes('--expectations-only'),guestOnly=process.argv.includes('--guest-only')||expectOnly;
const symbol=(b,name)=>BigInt(readElf(b.elf).symbols.get(name).value);
const regs=(vm,expected)=>Object.entries(expected).forEach(([r,v])=>assert.equal(vm.read_register(registerIndex(r)),u(v),r));
const runTo=(vm,b,name)=>{const pc=symbol(b,name);assert.ok(vm.run_until_breakpoints(new BigUint64Array([pc]),10000),name);assert.equal(vm.read_pc(),pc);};
const drain=(vm,out)=>{out=out.replaceAll('\r','');for(let i=0;i<1200&&!out.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)out+=String.fromCharCode(c);}assert.match(out,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(out,/usertrap\(\)/);};
let guestProjects=0,qemuProjects=0;
const qrun=async(source,label)=>{
 if(guestOnly)return;
 const b=await build(source,lesson,{},'linux');assert.equal(b.program,source);
 const d=await mkdtemp(join(tmpdir(),'fp-lesson-'));
 try{const f=join(d,'program.elf');await writeFile(f,b.elf);await chmod(f,0o755);
  const r=spawnSync(qemu,[f],{encoding:'utf8',timeout:10000});if(r.error)throw r.error;assert.equal(r.status,0,label+' '+r.stderr);qemuProjects++;console.log('QEMU_PROJECT',label,hash(b.elf));}
 finally{await rm(d,{recursive:true,force:true});}
};
function checks(expected,mem=[]){
 return Object.entries(expected).map(([reg,v])=>`    li t6,${hex(v)}\n    bne ${reg},t6,failed\n`).join('')+
 mem.map(([base,offset,bytes])=>bytes.map((v,i)=>`    lbu t5,${offset+i}(${base})\n    li t6,${v}\n    bne t5,t6,failed\n`).join('')).join('');
}
const linuxExit=(source,code)=>source.replace(/    li a0,\s*0\n    li a7,\s*2\n    ecall/,code+'    li a0,0\n    j exit_test\nfailed:\n    li a0,1\nexit_test:\n    li a7,93\n    ecall');
async function project(label,source,expected,{memory=[],trace=null}={}){
 const b=await build(source,lesson);assert.equal(b.program,source);
 const r=await executeRestored(b.elf,trace?b.entry:symbol(b,'inspect_result'));assert.ok(r.paused);
 try{
  if(trace)trace(r.vm,b);
  assert.equal(r.vm.read_pc(),symbol(b,'inspect_result'));regs(r.vm,expected);
  for(const [base,offset,bytes] of memory)assert.deepEqual(observedBytes(r.vm,BigInt(r.vm.read_register(registerIndex(base)))+BigInt(offset),bytes.length),bytes);
  console.log('GUEST_PROJECT',label,JSON.stringify({elfSha256:hash(b.elf),sourceSha256:hash(source),pc:hex(r.vm.read_pc()),registers:Object.fromEntries(Object.keys(expected).map(k=>[k,hex(r.vm.read_register(registerIndex(k)))])),memory:memory.map(([base,offset,bytes])=>({base,offset,bytes:observedBytes(r.vm,BigInt(r.vm.read_register(registerIndex(base)))+BigInt(offset),bytes.length)}))}));
  drain(r.vm,r.output);guestProjects++;
 }finally{r.vm.free();}
 await qrun(linuxExit(source,checks(expected,memory)),label);
}
if(process.argv.includes('--baseline')){
 for(const name of ['arithmetic.s','calibration.s']){
  const source=await load(name),b=await build(source,lesson);const r=execute(b.elf,{debugEntry:b.entry});assert.ok(r.paused);
  try{runTo(r.vm,b,'inspect_result');console.log('BASELINE',name,Object.fromEntries(['s0','s1','s2','s3','s4','s5','s6','t1','t2'].map(k=>[k,hex(r.vm.read_register(registerIndex(k)))])));}
  catch(e){console.log('BASELINE',name,'did not reach result',e.message);}
  finally{try{r.vm.free()}catch(e){console.log('BASELINE_CLEANUP',e.message);}}
 }
 process.exit(0);
}
if(!guestOnly){const v=spawnSync(qemu,['--version'],{encoding:'utf8'});if(v.error)throw v.error;assert.equal(v.status,0);console.log('QEMU',v.stdout.split('\n')[0]);}
if(!process.argv.includes('--scalar-only')&&!expectOnly){
const sourceTransfers=await load('transfers.s');
for(const [a,d] of [[0x3fc00000n,0xc004000000000000n],[0x80000000n,1n],[0x7fc00000n,0x7ff0000000000000n],[1n,0x8000000000000000n],[0xbf000000n,0x3ff8000000000000n]]){
 const src=a===0x3fc00000n&&d===0xc004000000000000n?sourceTransfers:sourceTransfers.replace('0x3fc00000',hex(a)).replace('0xc004000000000000',hex(d));
 const bytes=[...raw(a,4),...raw(0x11223344n,4),...raw(d,8),...raw(a,4),...raw(0x55667788n,4),...raw(d,8)];
 await project('8.3_transfer_'+hex(a),src,{t1:box(a),t2:d},{memory:[['t0',0,bytes]],trace(vm,b){
  const [pc]=resolveBreakpoints(b,{lines:[src.split('\n').findIndex(x=>x.trim()==='flw ft0,0(t0)')+1]});
  assert.ok(vm.run_until_breakpoints(new BigUint64Array([pc]),10000));const A=symbol(b,'src_s');
  assert.deepEqual(observedBytes(vm,A,32),[...bytes.slice(0,16),...raw(0n,4),...raw(0x55667788n,4),...raw(0n,8)]);
  vm.run_cycles(1);vm.run_cycles(1);vm.run_cycles(1);assert.deepEqual(observedBytes(vm,A+16n,4),raw(a,4));
  vm.run_cycles(1);assert.deepEqual(observedBytes(vm,A,32),bytes);runTo(vm,b,'inspect_result');
 }});
 if(process.argv.includes('--transfer-starter-only'))process.exit(0);
}
const a84=await load('arithmetic.s');
await project('8.4_exact_arithmetic',a84,{s0:1,s1:0x3f800000,s2:1,s3:0x3f800001,s4:1,s5:1,s6:1});
const fcall=await load('call.s');
for(const [a,b,result] of [[0x3ff8000000000000n,0x4000000000000000n,0x4014000000000000n],[0x4000000000000000n,0x4008000000000000n,0x4022000000000000n],[0xc000000000000000n,0x3fe0000000000000n,0xbfe0000000000000n],[0n,0x4010000000000000n,0x4010000000000000n]]){
 const src=fcall.replace(/li t0,0x[0-9a-f]+\n    fmv.d.x fa0,t0/,'li t0,'+hex(a)+'\n    fmv.d.x fa0,t0').replace(/li t0,0x[0-9a-f]+\n    fmv.d.x fa1,t0/,'li t0,'+hex(b)+'\n    fmv.d.x fa1,t0');
 await project('8.5_assembly_abi_'+hex(a),src,{t1:result,t2:0x401c000000000000n},{memory:[['sp',-8,raw(0x401c000000000000n,8)]],trace(vm,b){
  const sp=vm.read_register(2);assert.equal(sp%16n,0n);
  runTo(vm,b,'mul_add');assert.equal(vm.read_register(1),symbol(b,'after_call'));assert.equal(vm.read_register(2),sp);
  vm.run_cycles(1);assert.equal(vm.read_register(2),sp-16n);vm.run_cycles(1);
  assert.deepEqual(observedBytes(vm,sp-8n,8),raw(0x401c000000000000n,8));runTo(vm,b,'after_call');assert.equal(vm.read_register(2),sp);runTo(vm,b,'inspect_result');
 }});
}
const cal=await load('calibration.s');
for(const [m,x,b,res,flags] of [
 [0x4000000000000000n,0x4008000000000000n,0x3ff0000000000000n,0x401c000000000000n,0],
 [0x3fe0000000000000n,0x4020000000000000n,0xbff0000000000000n,0x4008000000000000n,0],
 [0xc000000000000000n,0x4008000000000000n,0x3ff0000000000000n,0xc014000000000000n,0],
 [0n,0x4010000000000000n,0xbff0000000000000n,0xbff0000000000000n,0],
 [0x7ff0000000000000n,0n,0x3ff0000000000000n,0x7ff8000000000000n,16],
 [0x7ff8000000000000n,0x4000000000000000n,0x3ff0000000000000n,0x7ff8000000000000n,0],
 [0x3ff0000000000001n,0x3feffffffffffffen,0xbff0000000000000n,0xb970000000000000n,0],
]){
 const src=cal.replace(/params: .dword .*/, 'params: .dword '+[m,x,b].map(hex).join(','));
 await project('8.6_calibration_'+hex(m),src,{t1:flags,t2:res},{memory:[['t0',0,[...raw(m,8),...raw(x,8),...raw(b,8)]]]});
}
}
// Bounded scalar family vectors; explicit source/expected raw register & memory.
const cases=[],modes=['rne','rtz','rdn','rup','rmm'];
for(const p of [
 {name:'d',w:8,sign:0x8000000000000000n,one:0x3ff0000000000000n,two:0x4000000000000000n,half:0x3fe0000000000000n,twoHalf:0x4004000000000000n,inf:0x7ff0000000000000n,nan:0x7ff8000000000000n,snan:0x7ff0000000000001n,max:0x7fefffffffffffffn,min:0x0010000000000000n,loOne:0x3fefffffffffffffn,loTwo:0x3feffffffffffffen,eps:0x3ca0000000000000n,fused:0xb970000000000000n,i32over:0x41e0000000000000n},
 {name:'s',w:4,sign:0x80000000n,one:0x3f800000n,two:0x40000000n,half:0x3f000000n,twoHalf:0x40200000n,inf:0x7f800000n,nan:0x7fc00000n,snan:0x7f800001n,max:0x7f7fffffn,min:0x00800000n,loOne:0x3f7fffffn,loTwo:0x3f7ffffen,eps:0x33800000n,fused:0xa8800000n,i32over:0x4f000000n},
]){
 const narrow=p.w===4,enc=x=>narrow?box(x):x;
 const add=(name,inps,ops,out,flags,{rm=0,dyn=false,int=false,prior=0,invalidBox=false}={})=>{
  const lines=inps.flatMap((x,i)=>[`li t4,${hex(i===0&&invalidBox?x:enc(x))}`,`fmv.d.x ft${i},t4`]);
  if(prior)lines.push(`li t4,${prior}`,'csrw fflags,t4');
  if(dyn)lines.push(`li t4,${rm}`,'csrw frm,t4');
  lines.push(...ops.replaceAll('{p}',p.name).replaceAll('{rm}',dyn?'dyn':modes[rm]).split('\n'));
  if(!int)lines.push('fmv.x.d t1,ft3');
  lines.push('sd t1,0(t0)','csrr t2,fflags','csrr t3,frm');
  cases.push({name:p.name+'_'+name,source:lines.join('\n'),expected:{t1:int?u(out):enc(out),t2:flags|prior,t3:dyn?rm:0},bytes:raw(int?u(out):enc(out),8)});
 };
 for(const negative of [false,true])for(let rm=0;rm<5;rm++){
  const sign=negative?p.sign:0n,roundedAway=rm===4||(negative?rm===2:rm===3);
  add('halfway_add_'+negative+'_'+modes[rm],[sign|p.one,sign|p.eps],'fadd.{p} ft3,ft0,ft1,{rm}',sign|(p.one+(roundedAway?1n:0n)),1,{rm,dyn:rm%2===1});
  const toInf=rm===0||rm===4||(negative?rm===2:rm===3);
  add('mul_overflow_'+negative+'_'+modes[rm],[sign|p.max,p.two],'fmul.{p} ft3,ft0,ft1,{rm}',sign|(toInf?p.inf:p.max),5,{rm});
  add('mul_underflow_'+negative+'_'+modes[rm],[sign|1n,p.half],'fmul.{p} ft3,ft0,ft1,{rm}',sign|(roundedAway?1n:0n),3,{rm});
  const mag=rm===0||rm===1?2:rm===2?(negative?3:2):rm===3?(negative?2:3):3;
  add('cvt_half_'+negative+'_'+modes[rm],[sign|p.twoHalf],'fcvt.w.{p} t1,ft0,{rm}',negative?-mag:mag,1,{rm,int:true,dyn:rm%2===0,prior:8});
 }
 add('mul_exact_subnormal',[p.min,p.half],'fmul.{p} ft3,ft0,ft1,{rm}',p.min>>1n,0);
 add('mul_exact_boundary',[((p.min<<1n)-1n),p.half],'fmul.{p} ft3,ft0,ft1,{rm}',p.min,3);
 add('mul_zero_inf',[0n,p.inf],'fmul.{p} ft3,ft0,ft1,{rm}',p.nan,16);
 add('separate_rounding',[p.one+1n,p.loTwo,p.sign|p.one],'fmul.{p} ft3,ft0,ft1,rne\nfadd.{p} ft3,ft3,ft2,rne',0n,1);
 add('fused_rounding',[p.one+1n,p.loTwo,p.sign|p.one],'fmadd.{p} ft3,ft0,ft1,ft2,rne',p.fused,0);
 add('fused_zero_inf',[0n,p.inf,p.nan],'fmadd.{p} ft3,ft0,ft1,ft2,rne',p.nan,16);
 add('fused_qnan',[p.nan,p.one,p.one],'fmadd.{p} ft3,ft0,ft1,ft2,rne',p.nan,0);
 for(const [n,x,out,f] of [['plus_inf',p.inf,2147483647,16],['minus_inf',p.sign|p.inf,-2147483648,16],['qnan',p.nan,2147483647,16],['snan',p.snan,2147483647,16],['positive_overflow',p.i32over,2147483647,16],['negative_min',p.sign|p.i32over,-2147483648,0],['negative_zero',p.sign,0,0]])add('cvt_'+n,[x],'fcvt.w.{p} t1,ft0,{rm}',out,f,{int:true});
 for(const [op,kind] of [['feq',2],['flt',1],['fle',0]]){
  add(op+'_signed_zero',[0n,p.sign],op+'.{p} t1,ft0,ft1',kind===1?0:1,0,{int:true});
  add(op+'_ordered',[p.one,p.two],op+'.{p} t1,ft0,ft1',kind===2?0:1,0,{int:true});
  add(op+'_qnan',[p.nan,p.one],op+'.{p} t1,ft0,ft1',0,kind===2?0:16,{int:true});
  add(op+'_snan',[p.one,p.snan],op+'.{p} t1,ft0,ft1',0,16,{int:true});
 }
 for(const [x,bit] of [[p.sign|p.inf,0],[p.sign|p.one,1],[p.sign|1n,2],[p.sign,3],[0n,4],[1n,5],[p.one,6],[p.inf,7],[p.snan,8],[p.nan,9]])add('class_'+bit,[x],'fclass.{p} t1,ft0',1<<bit,0,{int:true,prior:8});
 if(narrow){add('class_invalid_box',[p.one],'fclass.s t1,ft0',512,0,{int:true,invalidBox:true});add('cvt_invalid_box',[p.one],'fcvt.w.s t1,ft0,rne',2147483647,16,{int:true,invalidBox:true});}
}
const prelude='# Complete scalar technical FP qualification (not learner source).\n.option norvc\n.text\n.globl _start\n_start:\n    la t0,lesson_data\n';
const data='.data\n.align 3\nlesson_data: .dword 0\n';
const body=(items,linux=false)=>items.map((c,i)=>`\n# ${c.name}\n    csrw fflags,zero\n    csrw frm,zero\n    ${c.source.replaceAll('\n','\n    ')}\ncase_${i}:\n${linux?`    li a0,${i+1}\n`+checks(c.expected,[['t0',0,c.bytes]]):'    nop\n'}`).join('');
const full=prelude+body(cases)+'\n    li a0,0\n    li a7,2\n    ecall\n'+data;
const scalarFile=new URL('scalar.s',folder);
if(process.argv.includes('--write-fixture'))await writeFile(scalarFile,full);
assert.equal(await readFile(scalarFile,'utf8'),full);
// Production browser reuses only the static expected vectors, not runtime output.
if(expectOnly){
 console.log(JSON.stringify(cases.map((c,i)=>({name:c.name,symbol:'case_'+i,registerNames:Object.keys(c.expected),regs:Object.values(c.expected).map(hex),offset:0,bytes:c.bytes}))));
 process.exit(0);
}

const sb=await build(full,lesson);assert.equal(sb.program,full);console.log('SCALAR_ELF_SHA256',hash(sb.elf));
const rr=await executeRestored(sb.elf,sb.entry);assert.ok(rr.paused);
try{
 for(const [i,c] of cases.entries()){
  runTo(rr.vm,sb,'case_'+i);const actual=Object.fromEntries(Object.keys(c.expected).map(k=>[k,hex(rr.vm.read_register(registerIndex(k)))]));
  const bytes=observedBytes(rr.vm,symbol(sb,'lesson_data'),8);
  console.log('SCALAR',c.name,JSON.stringify({actual,expected:Object.fromEntries(Object.entries(c.expected).map(([k,v])=>[k,hex(v)])),bytes}));regs(rr.vm,c.expected);assert.deepEqual(bytes,c.bytes);
 }drain(rr.vm,rr.output);
}finally{rr.vm.free();}
if(!guestOnly)for(const precision of ['d','s']){
 const items=cases.filter(c=>c.name.startsWith(precision+'_'));
 // Split to keep the complete fixture within the real assembler source limit.
 for(let start=0;start<items.length;start+=30){
  const chunk=items.slice(start,start+30);
  const linux=prelude+body(chunk,true)+'\n    li a0,0\n    j exit_test\nfailed:\nexit_test:\n    li a7,93\n    ecall\n'+data;
  const b=await build(linux,lesson,{},'linux');const d=await mkdtemp(join(tmpdir(),'fp-lesson-scalar-'));
  try{const f=join(d,'program.elf');await writeFile(f,b.elf);await chmod(f,0o755);const run=spawnSync(qemu,[f],{encoding:'utf8',timeout:10000});if(run.error)throw run.error;assert.equal(run.status,0,chunk[run.status-1]?.name);console.log('QEMU_SCALAR',precision,start,chunk.length,hash(b.elf));}finally{await rm(d,{recursive:true,force:true});}
 }
}
console.log('SUMMARY',JSON.stringify({actualProjects:guestProjects,qemuProjects:guestOnly?null:qemuProjects,scalarCases:cases.length,guestScalarPassed:cases.length,qemuScalarPassed:guestOnly?null:cases.length,qemuScalarByteAssertions:guestOnly?null:cases.length*8}));
