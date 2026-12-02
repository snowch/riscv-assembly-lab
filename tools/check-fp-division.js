// Copyright © 2026 Christopher Snow
// #84 stage 2 scoped FDIV.S/D qualification. Complete technical fixture; no
// learner source or product observation change. Raw operands and bits only.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {build,execute} from './course-runner.js';
import {observedBytes,resolveBreakpoints} from '../site/course/debugging.js';
const fixture=new URL('../tests/fixtures/runtime-fp-division/program.s',import.meta.url);
const hex=x=>'0x'+BigInt.asUintN(64,BigInt(x)).toString(16).padStart(16,'0');
const raw=(bits,n)=>Array.from({length:n},(_,i)=>Number((bits>>BigInt(i*8))&255n));
const signed32=x=>BigInt.asUintN(64,BigInt.asIntN(32,x));
const box=x=>0xffffffff00000000n|x;
const modes=['rne','rtz','rdn','rup','rmm'];
const cases=[];
for(const p of [
 {name:'d',width:8,sign:0x8000000000000000n,one:0x3ff0000000000000n,two:0x4000000000000000n,three:0x4008000000000000n,half:0x3fe0000000000000n,inf:0x7ff0000000000000n,nan:0x7ff8000000000000n,qnan:0x7ff8000000001234n,snan:0x7ff0000000001234n,max:0x7fefffffffffffffn,minNormal:0x0010000000000000n,maxSub:0x000fffffffffffffn,belowOne:0x3fefffffffffffffn,thirdLo:0x3fd5555555555555n,nearestHi:false},
 {name:'s',width:4,sign:0x80000000n,one:0x3f800000n,two:0x40000000n,three:0x40400000n,half:0x3f000000n,inf:0x7f800000n,nan:0x7fc00000n,qnan:0x7fc12345n,snan:0x7f812345n,max:0x7f7fffffn,minNormal:0x00800000n,maxSub:0x007fffffn,belowOne:0x3f7fffffn,thirdLo:0x3eaaaaaan,nearestHi:true},
]){
 const narrow=p.name==='s',encode=x=>narrow?box(x):x;
 const add=(name,a,b,expected,flags,{rm=0,dynamic=false,prior=0,unboxedA=false,unboxedB=false,clear=false}={})=>{
  const instructions=[`li t4, ${hex(unboxedA?a:encode(a))}`,'fmv.d.x ft0,t4',`li t4, ${hex(unboxedB?b:encode(b))}`,'fmv.d.x ft1,t4'];
  if(prior||clear)instructions.push(`li t4,${prior||31}`,'csrw fflags,t4');
  if(clear)instructions.push('csrw fflags,zero');
  if(dynamic)instructions.push(`li t4,${rm}`,'csrw frm,t4');
  instructions.push(`fdiv.${p.name} ft2,ft0,ft1,${dynamic?'dyn':modes[rm]}`,'fmv.x.d t1,ft2',narrow?'fsw ft2,8(t0)':'fsd ft2,8(t0)',narrow?'lw t2,8(t0)':'ld t2,8(t0)','csrr t3,fflags','csrr t5,frm');
  cases.push({name:p.name+'_'+name,body:instructions.join('\n'),expected:[encode(expected),narrow?signed32(expected):expected,BigInt(flags|(clear?0:prior)),BigInt(dynamic?rm:0)],memory:raw(expected,p.width)});
 };
 for(const [name,a,b,x,f] of [
  ['one_pos_zero',p.one,0n,p.inf,8],['one_neg_zero',p.one,p.sign,p.sign|p.inf,8],
  ['neg_one_pos_zero',p.sign|p.one,0n,p.sign|p.inf,8],['neg_one_neg_zero',p.sign|p.one,p.sign,p.inf,8],
  ['zero_zero',0n,0n,p.nan,16],['neg_zero_zero',p.sign,0n,p.nan,16],['inf_inf',p.inf,p.inf,p.nan,16],
  ['inf_neg_zero',p.inf,p.sign,p.sign|p.inf,0],['zero_neg_one',0n,p.sign|p.one,p.sign,0],
  ['neg_zero_one',p.sign,p.one,p.sign,0],['finite_neg_inf',p.one,p.sign|p.inf,p.sign,0],
  ['qnan',p.qnan,p.one,p.nan,0],['snan',p.one,p.snan,p.nan,16],['qnan_snan',p.qnan,p.snan,p.nan,16],
  ['exact_half',p.one,p.two,p.half,0],['exact_subnormal',p.minNormal,p.two,p.minNormal>>1n,0],
 ])add(name,a,b,x,f);
 if(narrow){add('invalid_box_lhs',p.one,p.one,p.nan,0,{unboxedA:true});add('invalid_box_rhs',p.one,p.one,p.nan,0,{unboxedB:true});}
 // All explicit and dynamic modes on inexact positive/negative 1/3; flag
 // accrual with NV sentinel and an independent clear case below.
 for(const negative of [false,true])for(let rm=0;rm<5;rm++)for(const dynamic of [false,true]){
  const sign=negative?p.sign:0n,high=rm===0||rm===4?p.nearestHi:negative?rm===2:rm===3;
  add(`third_${negative?'negative':'positive'}_${modes[rm]}_${dynamic?'dynamic':'explicit'}`,sign|p.one,p.three,sign|(p.thirdLo+(high?1n:0n)),1,{rm,dynamic,prior:16});
 }
 // Minimum subnormal / 2 is an exact tie prior to rounding. UF+NX when
 // rounded to zero or min subnormal. All modes with both signs.
 for(const negative of [false,true])for(let rm=0;rm<5;rm++){
  const sign=negative?p.sign:0n,roundUp=rm===4||(negative?rm===2:rm===3);
  add(`underflow_${negative?'negative':'positive'}_${modes[rm]}`,sign|1n,p.two,sign|(roundUp?1n:0n),3,{rm,dynamic:rm%2===0});
 }
 for(const negative of [false,true])for(let rm=0;rm<5;rm++){
  const sign=negative?p.sign:0n,toInf=rm===0||rm===4||(negative?rm===2:rm===3);
  add('overflow_'+(negative?'negative_':'positive_')+modes[rm],sign|p.max,p.half,sign|(toInf?p.inf:p.max),5,{rm});
 }
 add('largest_exact_positive',p.max,p.one,p.max,0);
 add('largest_exact_negative',p.sign|p.max,p.one,p.sign|p.max,0);
 // Tininess after full-precision unbounded-exponent rounding: these
 // quotients are tiny even when subnormal-grid rounding yields min normal.
 add('tininess_rup',p.maxSub,p.belowOne,p.minNormal,3,{rm:3});
 add('tininess_rtz',p.maxSub,p.belowOne,p.maxSub,3,{rm:1});
 for(const negative of [false,true])for(const rm of [0,4]){
  const sign=negative?p.sign:0n;
  add(`tininess_midpoint_${negative?'negative':'positive'}_${modes[rm]}`,sign|((p.minNormal<<1n)-1n),p.two,sign|p.minNormal,3,{rm});
 }
 add('sticky_dz',p.one,0n,p.inf,8,{prior:1});
 add('clear_exact',p.one,p.two,p.half,0,{clear:true});
}
const lesson={id:'source-to-machine',kind:'program',language:'asm'};
const prelude='# Complete FDIV.S/D technical qualification program (not learner source).\n.option norvc\n.text\n.globl _start\n_start:\n    la t0, lesson_data\n';
const data='.data\n.align 3\nlesson_data:\n    .dword 0, 0\n';
const body=(items,checks)=>items.map((c,i)=>`\n# ${c.name}\n    csrw fflags,zero\n    csrw frm,zero\n    ${c.body.replaceAll('\n','\n    ')}\ncase_${i}:\n${checks?`    li a0,${i+1}\n`+c.expected.map((v,j)=>`    li t4,${hex(v)}\n    bne ${['t1','t2','t3','t5'][j]},t4,failed\n`).join('')+c.memory.map((v,j)=>`    lbu t6,${8+j}(t0)\n    li t4,${v}\n    bne t6,t4,failed\n`).join(''):'    nop\n'}`).join('');
const guestProgram=items=>prelude+body(items,false)+'\n    li a0,0\n    li a7,2\n    ecall\n'+data;
const hash=x=>createHash('sha256').update(x).digest('hex');
if(process.argv.includes('--baseline')){
 // Genuine stage-1 baseline only, not the strict repaired run.
 const items=cases.filter(c=>['d_one_neg_zero','d_zero_zero','s_one_neg_zero'].includes(c.name));
 for(const c of items){
  const source=guestProgram([c]),b=await build(source,lesson);assert.equal(b.program,source);
  const r=execute(b.elf,{debugEntry:b.entry});assert.ok(r.paused);
  try{
   const [pc]=resolveBreakpoints(b,{symbols:['case_0']});
   try{assert.ok(r.vm.run_until_breakpoints(new BigUint64Array([pc]),10000));console.log('BASELINE',c.name,JSON.stringify({actual:[6,7,28,30].map(i=>hex(r.vm.read_register(i))),expected:c.expected.map(hex)}));}
   catch(e){console.log('BASELINE',c.name,'did not reach result',e.message);}
  }finally{try{r.vm.free();}catch(e){console.log('BASELINE_CLEANUP',e.message);}}
 }
 process.exit(0);
}
if(process.argv.includes('--qemu-diagnostic')){
 const qemu=process.env.RISCV_QEMU??'qemu-riscv64';
 for(const c of cases.filter(c=>c.name.includes('tininess'))){
  const source=prelude+body([c],false)+'\n    sd t1,16(t0)\n    sd t2,24(t0)\n    sd t3,32(t0)\n    sd t5,40(t0)\n    li a0,1\n    addi a1,t0,16\n    li a2,32\n    li a7,64\n    ecall\n    li a0,0\n    li a7,93\n    ecall\n'+data+'    .dword 0,0,0,0\n';
  const lb=await build(source,lesson,{},'linux');const d=await mkdtemp(join(tmpdir(),'fp84-diagnostic-'));
  try{const file=join(d,'program.elf');await writeFile(file,lb.elf);await chmod(file,0o755);const res=spawnSync(qemu,[file],{timeout:10000});assert.equal(res.status,0,res.stderr.toString());assert.equal(res.stdout.length,32);console.log('QEMU_ACTUAL',c.name,[0,8,16,24].map(o=>hex(res.stdout.readBigUInt64LE(o))));}
  finally{await rm(d,{recursive:true,force:true});}
 }
 process.exit(0);
}
const guest=guestProgram(cases);
if(process.argv.includes('--write-fixture'))await writeFile(fixture,guest);
assert.equal(await readFile(fixture,'utf8'),guest);
// Browser replay shares only the static expected vectors, not runtime results.
if(process.argv.includes('--expectations-only')){
 console.log(JSON.stringify(cases.map((c,i)=>({name:c.name,symbol:'case_'+i,regs:c.expected.map(hex),offset:8,bytes:c.memory}))));
 process.exit(0);
}

const b=await build(guest,lesson);assert.equal(b.program,guest);console.log('GUEST_ELF_SHA256',hash(b.elf));
const r=execute(b.elf,{debugEntry:b.entry});assert.ok(r.paused);
try{
 for(const [i,c] of cases.entries()){
  const [pc]=resolveBreakpoints(b,{symbols:['case_'+i]});assert.notEqual(pc,undefined);
  assert.ok(r.vm.run_until_breakpoints(new BigUint64Array([pc]),10000),c.name);assert.equal(r.vm.read_pc(),pc);
  const actual=[6,7,28,30].map(j=>BigInt.asUintN(64,r.vm.read_register(j)));
  const bytes=observedBytes(r.vm,BigInt(b.data)+8n,c.memory.length);
  console.log('GUEST',c.name,JSON.stringify({pc:hex(pc),regs:actual.map(hex),expected:c.expected.map(hex),bytes:bytes.map(x=>x.toString(16).padStart(2,'0')).join(' ')}));
  assert.deepEqual(actual,c.expected,c.name);assert.deepEqual(bytes,c.memory,c.name);
 }
 let serial=r.output.replaceAll('\r','');
 for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__');i++){r.vm.run_cycles(100000);for(let c;(c=r.vm.get_output())!==0;)if(c!==13)serial+=String.fromCharCode(c);}
 assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(serial,/usertrap\(\)/);
}finally{r.vm.free();}
const guestOnly=process.argv.includes('--guest-only');
if(!guestOnly){
 const qemu=process.env.RISCV_QEMU??'qemu-riscv64';
 const version=spawnSync(qemu,['--version'],{encoding:'utf8'});if(version.error)throw version.error;assert.equal(version.status,0);
 for(const precision of ['d','s']){
  const items=cases.filter(c=>c.name.startsWith(precision+'_'));
  const linux=prelude+body(items,true)+'\n    li a0,0\n    j exit\nfailed:\nexit:\n    li a7,93\n    ecall\n'+data;
  const lb=await build(linux,lesson,{},'linux');assert.equal(lb.program,linux);
  const d=await mkdtemp(join(tmpdir(),'fp84-div-'));
  try{const file=join(d,'program.elf');await writeFile(file,lb.elf);await chmod(file,0o755);const res=spawnSync(qemu,[file],{encoding:'utf8',timeout:10000});if(res.error)throw res.error;assert.equal(res.status,0,precision+' failed case '+items[res.status-1]?.name+' '+res.stderr);console.log('QEMU',precision,version.stdout.split('\n')[0],hash(lb.elf));}
  finally{await rm(d,{recursive:true,force:true});}
 }
}
console.log('SUMMARY',JSON.stringify({vectors:cases.length,guestPassed:cases.length,independentQemuAssertions:guestOnly?null:cases.length,independentQemuMemoryBytes:guestOnly?null:cases.reduce((n,c)=>n+c.memory.length,0),actualGuestReturn:true}));
