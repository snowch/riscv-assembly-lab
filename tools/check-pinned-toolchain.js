// Copyright © 2026 Christopher Snow
// Workstream C technical-only qualification. Every object is explicitly sourced;
// no implicit runtime support, product UI or curriculum substitutions.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,chmod,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {assets,factories,execute} from './course-runner.js';
import {compileObject} from '../site/course/compiler.js';
import {readElf} from '../site/course/elf.js';
import {observedBytes} from '../site/course/debugging.js';

const root=new URL('../tests/fixtures/runtime-toolchain-qualification/',import.meta.url);
const fixture=(dir,name)=>readFile(new URL(dir+'/'+name,root),'utf8');
const hash=data=>createHash('sha256').update(data).digest('hex');
const h=x=>'0x'+BigInt.asUintN(64,BigInt(x)).toString(16);
const u=x=>BigInt.asUintN(64,BigInt(x));
const temp=await mkdtemp(join(tmpdir(),'riscv90-'));
const qemu=process.env.RISCV_QEMU??'qemu-riscv64';
const readelf=process.env.RISCV_READELF??'readelf';
const diagnostic=(kind,info)=>console.log(kind,JSON.stringify(info));
let artifactNumber=0,guestCount=0,qemuCount=0;
function external(command,args,expect=0){
 const r=spawnSync(command,args,{encoding:'utf8',timeout:20000});if(r.error)throw r.error;
 assert.equal(r.status,expect,r.stderr||r.stdout);return r.stdout;
}
async function save(name,bytes){const path=join(temp,++artifactNumber+'-'+name);await writeFile(path,bytes);return path;}
async function inspect(name,bytes,args=['-h','-SW','-sW','-rW']){
 const path=await save(name,bytes);const text=external(readelf,[...args,path]);
 diagnostic('ARTIFACT',{name,sha256:hash(bytes),bytes:bytes.length});
 console.log(text);return text;
}
function elf(bytes){const e=readElf(bytes);assert.equal(e.machine,243);assert.equal(e.elfClass,2);return e;}
function symbol(bytes,name){const s=elf(bytes).symbols.get(name);assert.ok(s&&s.section!==0,name);return BigInt(s.value);}
function undefinedSymbols(bytes){return [...elf(bytes).symbols.values()].filter(s=>s.name&&s.section===0).map(s=>s.name).sort();}
function relocations(bytes){
 const e=elf(bytes),records=[];
 for(const section of e.sections.filter(s=>s.type===4)){
  assert.equal(section.entrySize,24);
  for(let o=section.offset;o<section.offset+section.size;o+=24){const info=e.view.getBigUint64(o+8,true);
   const sym=e.tables.get(section.link)[Number(info>>32n)];
   records.push({section:section.name,offset:Number(e.view.getBigUint64(o,true)),kind:Number(info&0xffffffffn),symbol:sym.name,addend:Number(e.view.getBigInt64(o+16,true))});
  }
 }
 return records;
}
function compareLoadHeaders(bytes,text){
 const e=elf(bytes),v=e.view,u64=o=>Number(v.getBigUint64(o,true)),actual=[];
 for(let i=0;i<v.getUint16(56,true);i++){const o=u64(32)+i*v.getUint16(54,true);if(v.getUint32(o,true)!==1)continue;
  actual.push([u64(o+8),u64(o+16),u64(o+24),u64(o+32),u64(o+40),v.getUint32(o+4,true),u64(o+48)]);
 }
 const independent=text.split('\n').filter(x=>/^\s*LOAD\s/.test(x)).map(line=>{
  const parts=line.trim().split(/\s+/),flags=parts.slice(6,-1).join('');
  return [...parts.slice(1,6).map(Number),(flags.includes('R')?4:0)|(flags.includes('W')?2:0)|(flags.includes('E')?1:0),Number(parts.at(-1))];
 });
 assert.deepEqual(actual,independent);return actual;
}
function word(bytes,address){const e=elf(bytes);return e.view.getUint32(e.offset(Number(address)),true);}
function signed(n,bits){return BigInt.asIntN(bits,BigInt(n));}
async function asm(name,source,relax=false){
 const lines=[];const log=s=>lines.push(s);
 const m=await factories.as({noInitialRun:true,wasmBinary:assets.as,print:log,printErr:log});
 m.FS.writeFile(name,source);
 const object=name.replace(/\.s$/,'.o'),args=['-march=rv64gc','-mabi=lp64d',relax?'-mrelax':'-mno-relax','-g',name,'-o',object];
 const result=m.callMain(args);
 assert.equal(result,0,lines.join('\n'));
 const bytes=m.FS.readFile(object).slice();assert.equal(elf(bytes).view.getUint16(16,true),1);
 diagnostic('ASSEMBLE',{name,sourceSha256:hash(source),args,objectSha256:hash(bytes)});return bytes;
}
async function link(objects,{script=assets.script,relax=false,expectFailure=false,scriptName='user.ld'}={}){
 const lines=[];const log=s=>lines.push(s);const m=await factories.ld({noInitialRun:true,wasmBinary:assets.ld,print:log,printErr:log});
 for(const [name,bytes] of Object.entries(objects))m.FS.writeFile(name,bytes);
 m.FS.writeFile(scriptName,script);
 const args=[relax?'--relax':'--no-relax','--require-defined=_start','-T',scriptName,...Object.keys(objects),'-o','program.elf'];
 let status;try{status=m.callMain(args);}catch{status=1;}
 const diagnostics=lines.join('\n');diagnostic('LINK',{args,scriptSha256:hash(script),objects:Object.fromEntries(Object.entries(objects).map(([k,v])=>[k,hash(v)])),status,diagnostics});
 if(expectFailure){assert.notEqual(status,0);return diagnostics;}
 assert.equal(status,0,diagnostics);const bytes=m.FS.readFile('program.elf').slice();assert.equal(elf(bytes).view.getUint16(16,true),2);return bytes;
}
async function compilerOptions(source,flags){
 // Diagnostic-only invocation of the same pinned WASM API. Production adapter
 // keeps its exact default argv, never changed or replaced by this probe.
 let instance,log='';const decoder=new TextDecoder();
 ({instance}=await WebAssembly.instantiate(assets.compiler,{env:{
   jsConsoleLogWrite(p,n){log+=decoder.decode(new Uint8Array(instance.exports.memory.buffer,p,n));},
   jsConsoleLogFlush(){log+='\n';}
 }}));
 const str=value=>{const b=new TextEncoder().encode(value+'\0');const p=instance.exports.allocUint8(b.length);new Uint8Array(instance.exports.memory.buffer,p,b.length).set(b);return p;};
 const args=['-c','-nostdinc','-fno-common',...flags,'record.c'];
 try{
  const p=instance.exports.compile_program(str(JSON.stringify(args)),str(source));
  const n=new DataView(instance.exports.memory.buffer).getUint32(p,true);assert.ok(n>=64&&n<=8192);
  const bytes=new Uint8Array(instance.exports.memory.buffer,p+4,n).slice();
  diagnostic('C_OPTION_PROBE',{args,sourceSha256:hash(source),objectSha256:hash(bytes),undefined:undefinedSymbols(bytes),diagnostics:log.replaceAll('\0','').split('\n').filter(s=>/warning:|error:|unsupported/i.test(s)&&!s.includes('options')).slice(0,20)});
  return bytes;
 }catch(error){diagnostic('C_OPTION_PROBE_FAILED',{args,message:error.message,diagnostics:log.replaceAll('\0','').split('\n').filter(s=>/warning:|error:|unsupported/i.test(s)&&!s.includes('options')).slice(0,20)});return null;}
}
function drain(vm,out){for(let i=0;i<1200&&!out.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)out+=String.fromCharCode(c);}assert.match(out.replaceAll('\r',''),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(out,/usertrap\(\)/);}
function actual(bytes,pause,callback){
 const r=execute(bytes,{debugEntry:symbol(bytes,pause)});assert.ok(r.paused);
 try{assert.equal(r.vm.read_pc(),symbol(bytes,pause));callback(r.vm);drain(r.vm,r.output);guestCount++;}finally{r.vm.free();}
}
function expectReg(vm,index,value){assert.equal(vm.read_register(index),u(value));}
function runTo(vm,bytes,name){const address=symbol(bytes,name);assert.ok(vm.run_until_breakpoints(new BigUint64Array([address]),100000));assert.equal(vm.read_pc(),address);}
function mem(vm,address,length){return observedBytes(vm,address,length);}
function little(value,n=8){return Array.from({length:n},(_,i)=>Number((u(value)>>BigInt(i*8))&255n));}
function linuxExit(source,assertions){
 assert.ok(source.includes('    li a0,0\n    li a7,2\n    ecall')||source.includes('    li a0, 0\n    li a7, 2\n    ecall'));
 return source.replace(/    li a0,\s*0\n    li a7,\s*2\n    ecall/,assertions.map(([reg,val])=>`    li t5,${val}\n    bne ${reg},t5,failed90`).join('\n')+'\n    li a0,0\n    j exit90\nfailed90:\n    li a0,1\nexit90:\n    li a7,93\n    ecall');
}
async function qemuCase(source,others,options,assertions){
 const objects={'start.o':await asm('start.s',linuxExit(source,assertions),options.relax),...others};
 const bytes=await link(objects,options);const path=await save('linux.elf',bytes);await chmod(path,0o755);external(qemu,[path]);qemuCount++;
 diagnostic('QEMU_PASS',{elfSha256:hash(bytes),assertions});
}

try{
 console.log('VERSIONS',external(readelf,['--version']).split('\n')[0],external(qemu,['--version']).split('\n')[0]);
 // 5.7 exact two files. The failure is a blocker, not approved success.
 const start=await fixture('aggregate','start.s'),record=await fixture('aggregate','record.c');
 const actualC=await compileObject(assets.compiler,record,'record.c');
 const recordObject=actualC.bytes;assert.ok(undefinedSymbols(recordObject).includes('memset'));
 const r=relocations(recordObject);assert.ok(r.some(x=>x.symbol==='memset'));
 diagnostic('EXACT_AGGREGATE',{sourceSha256:hash(record),undefined:undefinedSymbols(recordObject),memsetRelocations:r.filter(x=>x.symbol==='memset'),compilerDiagnostics:actualC.diagnostics});
 const t=await inspect('record.o',recordObject);assert.match(t,/UND\s+memset/);assert.match(t,/memset/);
 const startObject=await asm('start.s',start);
 assert.match(await link({'start.o':startObject,'record.o':recordObject},{expectFailure:true}),/undefined reference to [`']?memset/);
 for(const flags of [['-O0'],['-O2'],['-fno-builtin','-Wunsupported'],['-ffreestanding','-Wunsupported'],['-nostdlib']]){
  const candidate=await compilerOptions(record,flags);
  if(candidate){assert.ok(undefinedSymbols(candidate).includes('memset'));assert.match(await link({'start.o':startObject,'record.o':candidate},{expectFailure:true}),/undefined reference to [`']?memset/);}
 }
 // Diagnostic only, NOT an approved learner-file change. Equivalent explicit
 // field assignment investigates whether an architect-approved source change
 // could preserve the small by-value aggregate without a support object.
 const assigned=record.replace('struct Pair q={p.x+1,p.y-1};','struct Pair q;\n    q.x=p.x+1;\n    q.y=p.y-1;');
 assert.notEqual(assigned,record);const dc=(await compileObject(assets.compiler,assigned,'record.c')).bytes;
 assert.deepEqual(undefinedSymbols(dc),[]);
 const diagnosticCases=[[7,-12,100,3,9],[0,-1,0,0,0],[255,-2147483648,10,-4,2],[1,2147483647,-20,8,-8],[128,0,-100,12,12],[5,-10,5,-99,99]];
 for(const [tag,reading,total,x,y] of diagnosticCases){
  const s=start.replace('.byte 7','.byte '+tag).replace('.word -12','.word '+reading).replace('.dword 100','.dword '+total).replace(/li a0,\s*3/, 'li a0,'+x).replace(/li a1,\s*9/,'li a1,'+y);
  const b=await link({'start.o':await asm('start.s',s),'record.o':dc});
  actual(b,'inspect_result',vm=>{expectReg(vm,9,tag+reading+total);expectReg(vm,18,160408);expectReg(vm,19,x+1);expectReg(vm,20,y-1);});
  diagnostic('DIAGNOSTIC_ONLY_ASSIGNMENT',{sourceSha256:hash(assigned),inputs:[tag,reading,total,x,y],results:[tag+reading+total,160408,x+1,y-1],elfSha256:hash(b)});
  await qemuCase(s,{'record.o':dc},{},[['s1',tag+reading+total],['s2',160408],['s3',x+1],['s4',y-1]]);
 }
 // 6.1/6.2/6.5 separate ET_REL objects, defined/undefined symbols and actual BSS.
 const s1=await fixture('directives','start.s'),d1=await fixture('directives','double.s');
 const a1=await asm('start.s',s1),o1=await asm('double.s',d1);
 assert.ok(undefinedSymbols(a1).includes('double_value'));assert.ok(!undefinedSymbols(o1).includes('double_value'));
 assert.equal(elf(a1).sections.find(x=>x.name==='.bss').type,8);assert.equal(elf(a1).sections.find(x=>x.name==='.bss').size,8);
 assert.equal(elf(a1).symbols.get('input').info>>4,0);
 await inspect('directives-start.o',a1);await inspect('double.o',o1);
 const b1=await link({'start.o':a1,'double.o':o1});
 const inspect1=await inspect('directives.elf',b1,['-h','-SW','-lW','-sW']);assert.match(inspect1,/NOBITS/);assert.equal(compareLoadHeaders(b1,inspect1).length,2);assert.match(inspect1,/Entry point address:\s+0x10000/);
 assert.equal(elf(b1).entry,Number(symbol(b1,'_start')));
 actual(b1,'_start',vm=>{
  const scratch=symbol(b1,'scratch');assert.deepEqual(mem(vm,scratch,8),little(0));
  runTo(vm,b1,'inspect_result');expectReg(vm,9,42);assert.deepEqual(mem(vm,scratch,8),little(42));
 });
 await qemuCase(s1,{'double.o':o1},{},[['s1',42]]);
 const missing=await asm('start.s',s1.replace('call double_value','call double_missing'));
 assert.match(await link({'start.o':missing,'double.o':o1},{expectFailure:true}),/double_missing/);
 // 6.3 actual explicit paired relocation and linked arithmetic.
 const rs=await fixture('relocations','start.s'),rd=await fixture('relocations','data.s');
 const ra=await asm('start.s',rs),ro=await asm('data.s',rd);
 const rr=relocations(ra);assert.ok(rr.some(x=>x.kind===23&&x.symbol==='item'));assert.ok(rr.some(x=>x.kind===24&&x.symbol==='anchor'));
 const reltext=await inspect('relocations-start.o',ra);assert.match(reltext,/R_RISCV_PCREL_HI20\s+\d+\s+item/);assert.match(reltext,/R_RISCV_PCREL_LO12_I\s+\d+\s+anchor/);
 const rb=await link({'start.o':ra,'data.o':ro});
 const P=symbol(rb,'anchor'),A=symbol(rb,'item'),D=A-P,H=(D+2048n)>>12n,L=D-(H<<12n);
 const first=word(rb,P),second=word(rb,P+4n);assert.equal(first&127,0x17);assert.equal(second&127,0x13);
 assert.equal(signed(first>>>12,20),H);assert.equal(signed(second>>>20,12),L);
 actual(rb,'anchor',vm=>{vm.run_cycles(1);expectReg(vm,5,P+(H<<12n));vm.run_cycles(1);expectReg(vm,5,A);vm.run_cycles(1);expectReg(vm,9,37);assert.equal(vm.read_pc(),symbol(rb,'inspect_result'));});
 diagnostic('RELOCATION_OBSERVED',{P:h(P),A:h(A),D:Number(D),H:Number(H),L:Number(L),instructions:[h(first),h(second)],elfSha256:hash(rb)});
 const badLow=await asm('start.s',rs.replace('%pcrel_lo(anchor)','%pcrel_lo(item)'));
 assert.match(await link({'start.o':badLow,'data.o':ro},{expectFailure:true}),/dangerous relocation|%pcrel_lo|matching %pcrel_hi/i);
 // Technical link-only relocation boundaries, including negative D.
 const boundaryStart=await fixture('relocation-boundaries','start.s'),boundaryData=await fixture('relocation-boundaries','data.s'),boundaryScript=await fixture('relocation-boundaries','layout.ld');
 const boundaryObjects={'start.o':await asm('start.s',boundaryStart),'data.o':await asm('data.s',boundaryData)};
 for(const [delta,high,low] of [[2047,0,2047],[2048,1,-2048],[-2048,0,-2048],[-2049,-1,2047]]){
  const layout=boundaryScript.replaceAll('ITEM_ADDRESS',h(0x10000+delta));
  const b=await link(boundaryObjects,{script:layout,scriptName:'layout.ld'});
  const p=symbol(b,'anchor'),a=symbol(b,'item');assert.equal(a-p,BigInt(delta));
  assert.equal(signed(word(b,p)>>>12,20),BigInt(high));assert.equal(signed(word(b,p+4n)>>>20,12),BigInt(low));
  const independent=await inspect('boundary-link-only.elf',b,['-h','-sW','-lW']);
  assert.match(independent,/\bitem\b/);diagnostic('LINK_ONLY_BOUNDARY',{delta,high,low,P:h(p),A:h(a),elfSha256:hash(b),executed:false});
 }
 // 6.4 same actual objects linked twice with explicit flags.
 const ls=await fixture('relaxation','start.s'),ld=await fixture('relaxation','increment.s');
 const la=await asm('start.s',ls,true),lo=await asm('increment.s',ld,true);
 const lr=relocations(la);assert.ok(lr.some(x=>x.kind===18||x.kind===19));assert.ok(lr.some(x=>x.kind===51));
 const lt=await inspect('relaxation-start.o',la);assert.match(lt,/R_RISCV_CALL/);assert.match(lt,/R_RISCV_RELAX/);
 for(const relax of [false,true]){
  const b=await link({'start.o':la,'increment.o':lo},{relax});
  const call=symbol(b,'call_site'),ret=symbol(b,'return_here'),target=symbol(b,'increment');
  assert.equal(ret-call,relax?4n:8n);
  assert.equal(word(b,call)&127,relax?0x6f:0x17);
  if(!relax)assert.equal(word(b,call+4n)&127,0x67);
  actual(b,'call_site',vm=>{vm.run_cycles(1);if(!relax)vm.run_cycles(1);assert.equal(vm.read_pc(),target);expectReg(vm,1,ret);runTo(vm,b,'return_here');expectReg(vm,10,8);vm.run_cycles(1);expectReg(vm,9,8);});
  diagnostic('RELAXATION_OBSERVED',{relax,call:h(call),target:h(target),returnHere:h(ret),returnAddress:h(ret),width:Number(ret-call),words:relax?[h(word(b,call))]:[h(word(b,call)),h(word(b,call+4n))],elfSha256:hash(b)});
  await qemuCase(ls,{'increment.o':lo},{relax},[['s1',8]]);
 }
 const na=await asm('start.s',ls.replace('.option relax','.option norelax'),true);
 assert.ok(!relocations(na).some(x=>x.kind===51));const nb=await link({'start.o':na,'increment.o':lo},{relax:true});
 assert.equal(symbol(nb,'return_here')-symbol(nb,'call_site'),8n);
 actual(nb,'inspect_result',vm=>expectReg(vm,9,8));
 // 6.6 safe explicit program layout and actual zero-filled bytes.
 const cs=await fixture('layout','start.s'),script=await fixture('layout','layout.ld');
 for(const [base,value] of [[0x12000,19],[0x14000,0],[0x16000,99]]){
   const c=cs.replace('.dword 19','.dword '+value),custom=script.replace('0x12000',h(base));
   const b=await link({'start.o':await asm('start.s',c)},{script:custom,scriptName:'layout.ld'});
   const e=elf(b);assert.equal(e.entry,0x10000);assert.equal(symbol(b,'value'),BigInt(base));assert.equal(symbol(b,'buffer'),BigInt(base+8));
   actual(b,'before_store',vm=>{expectReg(vm,5,base);expectReg(vm,6,base+8);expectReg(vm,9,value);assert.deepEqual(mem(vm,BigInt(base+8),16),little(0,16));vm.run_cycles(1);assert.deepEqual(mem(vm,BigInt(base+8),16),[...little(value),...little(0)]);});
   const txt=await inspect('custom-layout.elf',b,['-h','-SW','-lW','-sW']);assert.match(txt,/LOAD\s+0x[0-9a-f]+\s+0x0000000000010000/);
   const loads=compareLoadHeaders(b,txt);assert.equal(loads.length,2);assert.equal(loads[0][1],0x10000);assert.equal(loads[0][5],5);assert.equal(loads[1][1],base);assert.equal(loads[1][5],6);assert.equal(loads[1][3],8);assert.equal(loads[1][4],24);
   await qemuCase(c,{}, {script:custom,scriptName:'layout.ld'},[['s1',value]]);
 }
 const overlap=script.replace('0x12000','0x10004');
 const invalid=await asm('start.s',cs);
 assert.match(await link({'start.o':invalid},{script:overlap,scriptName:'layout.ld',expectFailure:true}),/overlap/i);
 // 6.7 actual three explicit objects.
 const ms=await fixture('mixed','start.s'),mc=await fixture('mixed','calculate.c'),ma=await fixture('mixed','add.s');
 const mo=(await compileObject(assets.compiler,mc,'calculate.c')).bytes,ao=await asm('add.s',ma);
 assert.deepEqual(undefinedSymbols(mo),['add_pair']);const mb=await link({'start.o':await asm('start.s',ms),'calculate.o':mo,'add.o':ao});
 actual(mb,'inspect_result',vm=>expectReg(vm,9,15));await qemuCase(ms,{'calculate.o':mo,'add.o':ao},{},[['s1',15]]);
 diagnostic('SUMMARY',{guestCount,qemuCount,exactAggregate:'BLOCKED: compiler-generated memset',diagnosticOnlyAssignedFields:6,qualified:'bounded pinned object/ELF/relocation/relaxation/layout/mixed technical paths; not product multi-file UI'});
}finally{await rm(temp,{recursive:true,force:true});}
