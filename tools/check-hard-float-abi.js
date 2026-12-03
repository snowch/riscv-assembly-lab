// Copyright © 2026 Christopher Snow
// Technical separate C/assembly qualification, real LP64D ABI boundaries.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,rm,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {compileObject} from '../site/course/compiler.js';
import {buildProgram} from '../site/build.js';
import {assets,factories,execute} from './course-runner.js';
import {readElf} from '../site/course/elf.js';
const source=await readFile(new URL('../tests/fixtures/runtime-hard-float/caller.s',import.meta.url),'utf8');
const csource=await readFile(new URL('../tests/fixtures/runtime-hard-float/bridge.c',import.meta.url),'utf8');
const pinnedOnly=process.argv.includes('--pinned-guest-only');
const prefix=process.env.RISCV_GNU_PREFIX??'riscv64-linux-gnu-';
const qemu=process.env.RISCV_QEMU??'qemu-riscv64';
const readelf=process.env.RISCV_READELF??'readelf';
const objdump=process.env.RISCV_OBJDUMP??prefix+'objdump';
const h=n=>'0x'+BigInt.asUintN(64,BigInt(n)).toString(16).padStart(16,'0');
const hash=b=>createHash('sha256').update(b).digest('hex');
const rawDouble=n=>{const b=new ArrayBuffer(8),v=new DataView(b);v.setFloat64(0,n,true);return v.getBigUint64(0,true);};
const dir=await mkdtemp(join(tmpdir(),'riscv-hard-float-abi-'));
const f0sent=0x401c000000000000n,f1sent=0x8000000000000000n,clobber=0x7ff8123456789abcn;
const cases=[
 {label:'starter',a:1.5,b:2},
 {label:'fresh-positive',a:2,b:3},
 {label:'fresh-negative',a:-2,b:0.5},
 {label:'fresh-zero',a:0,b:4},
 {label:'missing-fld',a:1.5,b:2,broken:true},
];
function command(name,args,{allowFailure=false}={}){
 const r=spawnSync(name,args,{encoding:'utf8',timeout:15000});
 if(r.error)throw r.error;
 if(!allowFailure)assert.equal(r.status,0,name+' '+args.join(' ')+'\n'+r.stderr);
 return r;
}
function flags(elf){return new DataView(elf.buffer,elf.byteOffset,elf.byteLength).getUint32(48,true);}
function edit(c){
 let p=source.replace('li t0,0x3ff8000000000000\n    fmv.d.x fa0,t0','li t0,'+h(rawDouble(c.a))+'\n    fmv.d.x fa0,t0').replace('li t0,0x4000000000000000\n    fmv.d.x fa1,t0','li t0,'+h(rawDouble(c.b))+'\n    fmv.d.x fa1,t0');
 if(c.broken)p=p.replace('    fld fs0,8(sp)\n','');
 return p;
}
function linuxVerification(p,c){
 // The Linux reference alone adds explicit assertion code, never in the
 // xv6 or learner source. Same complete visible computation and C object.
 const expected=h(rawDouble(c.a*c.b+2*c.b));
 return p.replace('after_c:\n    li a0,0\n    li a7,2\n    ecall',`after_c:
    bne sp,s2,abi_bad
    andi t1,sp,15
    bnez t1,abi_bad
    fmv.x.d t1,fa0
    li t2,${expected}
    bne t1,t2,abi_bad
    fmv.x.d t1,fs0
    li t2,${h(f0sent)}
    bne t1,t2,abi_bad
    fmv.x.d t1,fs1
    li t2,${h(f1sent)}
    bne t1,t2,abi_bad
    li a0,0
    li a7,93
    ecall
abi_bad:
    li a0,1
    li a7,93
    ecall`).replace('asm_return:\n    ret',`asm_return:
    ld t1,-8(sp)
    fmv.x.d t2,fs0
    bne t1,t2,abi_bad
    andi t1,sp,15
    bnez t1,abi_bad
    ret`);
}
async function pinnedLink(p,obj){return (await buildProgram(p,{...assets,objects:{'bridge.o':obj},debug:true},factories,'caller.s')).elf;}
async function nativeLink(p,obj,out){
 const a=join(dir,'caller.s'),o=join(dir,'caller.o'),co=join(dir,'bridge-native.o'),e=join(dir,out);
 await writeFile(a,p);await writeFile(co,obj);
 command(prefix+'as',['-march=rv64gc','-mabi=lp64d','-mno-relax','-g','-o',o,a]);
 command(prefix+'ld',['-melf64lriscv','--no-relax','-T',new URL('../site/course/user.ld',import.meta.url).pathname,'-o',e,o,co]);
 return new Uint8Array(await readFile(e));
}
function observe(elf,c,compiler){
 const parsed=readElf(elf),sym=n=>BigInt(parsed.symbols.get(n).value);
 assert.equal(flags(elf)&6,4,'linked double-float ABI');
 const r=execute(elf,{debugEntry:parsed.entry});assert.ok(r.paused);
 const vm=r.vm,rows=[];
 const log=(name)=>{
  const at=sym(name);let reached=false;
  for(let i=0;i<1200&&!reached;i++)reached=vm.run_until_breakpoints(new BigUint64Array([at]),100000);
  assert.ok(reached,name);assert.equal(vm.read_pc(),at);
  const fp=vm.read_user_fp_state();assert.equal(fp.length,35);
  const row={name,pc:at,sp:vm.read_register(2),ra:vm.read_register(1),s2:vm.read_register(18),fa0:fp[13],fa1:fp[14],fs0:fp[11],fs1:fp[12],ft0:fp[3]};
  rows.push(row);return row;
 };
 try{
  const before=log('before_c');
  assert.equal(before.sp%16n,0n);assert.equal(before.s2,before.sp);
  assert.equal(before.fa0,rawDouble(c.a));assert.equal(before.fa1,rawDouble(c.b));
  assert.equal(before.fs0,f0sent);assert.equal(before.fs1,f1sent);
  const enter=log('asm_entry');
  assert.equal(enter.sp%16n,0n);assert.equal(enter.fa0,rawDouble(c.a));assert.equal(enter.fa1,rawDouble(c.b));
  const bridge=parsed.symbols.get('c_bridge');assert.ok(enter.ra>=BigInt(bridge.value)&&enter.ra<BigInt(bridge.value+bridge.size),'actual return address in independently compiled C');
  const saved=log('asm_saved');assert.equal(saved.sp,enter.sp-16n);assert.equal(saved.sp%16n,0n);
  const err=new Uint8Array(1),bits=BigInt.asUintN(64,vm.load_doubleword(saved.sp+8n,err));assert.equal(err[0],0);assert.equal(bits,enter.fs0);
  const ret=log('asm_return');assert.equal(ret.sp,enter.sp);assert.equal(ret.ra,enter.ra);
  assert.equal(ret.fa0,rawDouble(c.a*c.b+c.b));assert.equal(ret.fa1,clobber);assert.equal(ret.ft0,clobber);
  assert.equal(ret.fs1,enter.fs1);
  if(c.broken)assert.notEqual(ret.fs0,enter.fs0,'actual missing restore must violate callee-save');
  else assert.equal(ret.fs0,enter.fs0);
  const after=log('after_c');assert.equal(after.sp,before.sp);assert.equal(after.ra,sym('after_c'));assert.equal(after.s2,before.s2);
  // Some compilers keep b in fs0 across the call. A broken assembly callee
  // may consequently also corrupt the computed C result. No success inferred.
  if(!c.broken){assert.equal(after.fa0,rawDouble(c.a*c.b+2*c.b));assert.equal(after.fs0,f0sent);assert.equal(after.fs1,f1sent);}
  let serial=r.output.replaceAll('\r','');for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__\n');i++){
    vm.run_cycles(100000);for(let x;(x=vm.get_output())!==0;)if(x!==13)serial+=String.fromCharCode(x);
  }
  assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__\n/);assert.doesNotMatch(serial,/usertrap\(\)/);
  console.log('ACTUAL_ABI',JSON.stringify({compiler,label:c.label,elfSHA256:hash(elf),calleeSaveViolation:!!c.broken,actualGuestReturn:true,savedFs0:h(bits),rows:rows.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='bigint'?h(v):v])))}));
 }finally{vm.free();}
}
try{
 const tcc=await compileObject(assets.compiler,csource,'bridge.c');assert.equal(flags(tcc.bytes)&6,4);
 const tccFile=join(dir,'bridge-tcc.o');await writeFile(tccFile,tcc.bytes);
 const compilers=[['pinned-tcc-wasm',tcc.bytes,tccFile,pinnedLink]];
 if(!pinnedOnly){
  const cfile=join(dir,'bridge.c'),gfile=join(dir,'bridge-gcc.o');await writeFile(cfile,csource);
  console.log('GCC_VERSION',command(prefix+'gcc',['--version']).stdout.split('\n')[0]);
  console.log('QEMU_VERSION',command(qemu,['--version']).stdout.split('\n')[0]);
  console.log('READELF_VERSION',command(readelf,['--version']).stdout.split('\n')[0]);
  command(prefix+'gcc',['-march=rv64gc','-mabi=lp64d','-O2','-ffreestanding','-fno-common','-fno-pic','-fno-stack-protector','-mno-relax','-c',cfile,'-o',gfile]);
  const gcc=new Uint8Array(await readFile(gfile));assert.equal(flags(gcc)&6,4);
  compilers.push(['native-gcc',gcc,gfile,nativeLink]);
 }
 for(const [compiler,obj,path,link] of compilers){
  console.log('C_OBJECT',JSON.stringify({compiler,sourceSHA256:hash(csource),sha256:hash(obj),eFlags:flags(obj),bytes:obj.length}));
  if(!pinnedOnly){
   console.log(command(readelf,['-h','-A','-r',path]).stdout);
   console.log(command(objdump,['-dr',path]).stdout);
  }
  for(const c of cases){
   const elf=await link(edit(c),obj,'guest.elf');
   observe(elf,c,compiler);
   if(!pinnedOnly&&c.label==='starter'){
    const linked=join(dir,'starter-'+compiler+'.elf');await writeFile(linked,elf);
    console.log('ACTUAL_LINKED',compiler,command(readelf,['-h','-A',linked]).stdout,command(objdump,['-d',linked]).stdout);
   }
   if(pinnedOnly)continue;
   const linux=await link(linuxVerification(edit(c),c),obj,'linux.elf');
   const binary=join(dir,'qemu-'+compiler+'.elf');await writeFile(binary,linux);await chmod(binary,0o755);
   const q=command(qemu,['-cpu','rv64',binary],{allowFailure:true});
   assert.equal(q.status,c.broken?1:0,compiler+' '+c.label+' independent actual exit: '+q.stderr);
   console.log('QEMU_REFERENCE',JSON.stringify({compiler,label:c.label,expectedExit:c.broken?1:0,actualExit:q.status,elfSHA256:hash(linux)}));
  }
 }
 console.log('SUMMARY',JSON.stringify({pinnedTccGuestPass:4,nativeGccGuestPass:pinnedOnly?null:4,actualNegativeAbiViolations:pinnedOnly?1:2,independentQemuPositive:pinnedOnly?null:8,independentQemuNegative:pinnedOnly?null:2}));
}finally{await rm(dir,{force:true,recursive:true});}
