// Copyright © 2026 Christopher Snow
// Technical browser test of production course worker, with complete #84
// source, real checkpoint and real guest. No learner route/catalogue changes.
import assert from 'node:assert/strict';
import {readElf} from '../site/course/elf.js';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const dir=fileURLToPath(new URL('../site/',import.meta.url));
const parent=[0x8000000000000000n,0n,0xffffffff3fc00000n,0x7ff8123456789abcn,...Array.from({length:28},(_,i)=>0x3ff0000000000000n+BigInt(i+4)*0x100001n),40n];
const child=[0n,0x8000000000000000n,0xffffffffc0000000n,0x7ff8000012345678n,...Array.from({length:28},(_,i)=>0x4000000000000000n+BigInt(i+4)*0x200003n),97n];
const names=['parent_before_fork','child_inherited','child_change_next','child_checkpoint','child_resumed','parent_resumed'];
const source=await readFile(new URL('../tests/fixtures/runtime-fp-context/direct-context.s',import.meta.url),'utf8');
const server=createServer(async (req,res)=>{
  try{
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Runtime worker test</title>');return;}
    const file=resolve(dir,'.'+path);
    if(!file.startsWith(dir.endsWith(sep)?dir:dir+sep))throw new Error('invalid path');
    const type={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.wasm':'application/wasm','.ld':'text/plain'}[extname(file)]??'application/octet-stream';
    res.writeHead(200,{'Content-Type':type});res.end(await readFile(file));
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;try{
  browser=await chromium.launch({headless:true});
  console.log('CHROMIUM',browser.version());
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  assert.doesNotMatch(source,/fmv\.x\.|fs[wd]|csrr|sample/);
  const edited=source.replace('0x8000000000000000','0x4008000000000000');
  const cases=[
    {mode:'cold',source,cold:true},
    {mode:'restored',source},
    {mode:'fresh-edited',source:edited},
    {mode:'terminated',source:edited,cancel:true},
    {mode:'invalid',source:source.replace('fmv.d.x f0,t0','fmv.d.x f32,t0'),invalid:true},
    {mode:'default-no-opt-in',source,default:true}
  ];
  const output=await page.evaluate(async ({cases,names})=>{
    const get=async path=>{const r=await fetch(path);if(!r.ok)throw new Error(path);return new Uint8Array(await r.arrayBuffer());};
    const paths={as:'vendor/binutils/as-new.wasm',ld:'vendor/binutils/ld-new.wasm',objdump:'vendor/binutils/objdump.wasm',compiler:'vendor/compiler/tcc.wasm',runtime:'vendor/runtime/riscv_emu_rust_wasm_bg.wasm',kernel:'images/kernel',disk:'images/fs.img'};
    const prepared=Object.fromEntries(await Promise.all(Object.entries(paths).map(async([k,p])=>[k,await get(p)])));
    prepared.script=await(await fetch('course/user.ld')).text();
    prepared.checkpoint={metadata:await(await fetch('images/boot-checkpoint.json')).json(),bytes:await get('images/boot-checkpoint.bin')};
    const results=[];
    for(const c of cases){
      const worker=new Worker('/course/worker.js');
      try{
        const result=await new Promise((yes,no)=>{
          const info={mode:c.mode,phases:[],snapshots:[],serial:'',built:null,done:false,error:null,terminated:false};
          let expectedIndex=0, inspect=null, stepFrom=null;
          const timer=setTimeout(()=>no(new Error(c.mode+' timeout')),90000);
          const fail=m=>{clearTimeout(timer);no(new Error(c.mode+': '+m));};
          worker.onerror=e=>fail(e.message);
          worker.onmessage=({data:m})=>{
            if(m.type==='error'){
              if(c.invalid){info.error=m.message;clearTimeout(timer);yes(info);}
              else fail(m.message);
            }
            if(m.type==='built')info.built={program:m.program,symbols:m.symbols,entry:m.entry,fpIdentity:m.fpIdentity??null,elf:Array.from(m.elf)};
            if(m.type==='phase')info.phases.push(m.message);
            if(m.type==='serial')info.serial+=m.text;
            if(m.type==='snapshot'){
              if(c.invalid)return fail('invalid build produced fabricated observation');
              if(c.default){
                if('fpObservation' in m.state)return fail('default payload changed without opt-in');
                info.snapshots.push({pc:m.pc,pauseId:m.pauseId,defaultWithoutFp:true});
                worker.postMessage({action:'continue'});return;
              }
              const fp=m.state.fpObservation;
              if(!fp?.available)return fail('missing current direct architectural observation');
              if(fp.pc!==m.pc||fp.pauseId!==m.pauseId)return fail('stale snapshot identity');
              if(!info.built||Object.keys(info.built.fpIdentity).some(k=>fp[k]!==info.built.fpIdentity[k]))return fail('stale run/build identity');
              if(inspect){
                if(JSON.stringify(inspect.fp)!==JSON.stringify(fp)||inspect.pc!==m.pc||inspect.pauseId!==m.pauseId)return fail('same pause inspection changed or stale');
                const name=inspect.name;
                info.snapshots.at(-1).samePauseInspection=true;
                inspect=null;
                if(c.cancel){worker.terminate();info.terminated=true;clearTimeout(timer);yes(info);return;}
                if(name==='child_change_next'){
                  stepFrom={pc:m.pc,pauseId:m.pauseId};worker.postMessage({action:'step'});
                }else worker.postMessage({action:'continue'});
                return;
              }
              let name;
              if(stepFrom){
                if(BigInt(m.pc)!==BigInt(stepFrom.pc)+4n||m.pauseId!==stepFrom.pauseId+1||!m.trace?.instruction)return fail('missing actual Step');
                name='child_actual_step';stepFrom=null;
              }else{
                name=names[expectedIndex++];
                const addr=info.built.symbols.find(s=>s.name===name)?.address;
                if(!name||BigInt(m.pc)!==BigInt(addr))return fail('wrong linked current PC '+m.pc+' '+name);
              }
              const row={name,pc:m.pc,pauseId:m.pauseId,fp,trace:m.trace,samePauseInspection:false};
              info.snapshots.push(row);inspect=row;
              worker.postMessage({action:'inspect'});
            }
            if(m.type==='done'){info.done=true;clearTimeout(timer);yes(info);}
          };
          worker.postMessage({source:c.source,lesson:{id:'source-to-machine',kind:'program',language:'asm',memory:'data'},debug:true,observeUserFp:!c.default,startAtBreakpoint:true,breakpoints:{symbols:c.default?['parent_before_fork']:names},prepared:c.cold?{...prepared,checkpoint:null}:prepared});
        });
        results.push(result);
      }finally{worker.terminate();}
    }
    return results;
  },{cases,names});
  const hash=value=>createHash('sha256').update(value).digest('hex');
  const ids=new Set();
  for(const r of output){
    const c=cases.find(c=>c.mode===r.mode);
    if(c.invalid){assert.equal(r.built,null);assert.equal(r.snapshots.length,0);assert.match(r.error,/illegal operands|invalid/i);console.log('INVALID',JSON.stringify({error:r.error,noSnapshot:true}));continue;}
    assert.equal(r.built.program,c.source);
    if(c.default){assert.equal(r.built.fpIdentity,null);assert.equal(r.snapshots.length,1);assert.equal(r.snapshots[0].defaultWithoutFp,true);assert.ok(r.done);console.log('DEFAULT',JSON.stringify({noNewPayload:true,actualGuestReturn:true}));continue;}
    assert.ok(r.built.fpIdentity);const identity=r.built.fpIdentity;assert.equal(identity.elfSHA256,hash(Uint8Array.from(r.built.elf)));assert.equal(identity.programSHA256,hash(c.source));
    assert.ok(!ids.has(identity.runId));ids.add(identity.runId);
    const p=parent.slice(0,-1),q=child.slice(0,-1),mid=p.slice();
    if(c.source===edited)p[0]=0x4008000000000000n;
    mid.splice(0,mid.length,...p);mid[0]=0n;
    const ordered=['parent_before_fork','child_inherited','child_change_next','child_actual_step','child_checkpoint','child_resumed','parent_resumed'];
    const values=[p,p,p,mid,q,q,p],fcsr=[40n,40n,40n,40n,97n,97n,40n];
    const h=n=>'0x'+n.toString(16).padStart(16,'0');
    const spaces={};
    assert.deepEqual(r.snapshots.map(s=>s.name),c.cancel?ordered.slice(0,1):ordered);
    for(let i=0;i<r.snapshots.length;i++){
      const row=r.snapshots[i],fp=row.fp;assert.equal(row.samePauseInspection,true);assert.equal(row.pauseId,i+1);assert.equal(fp.source,'architectural-user-fpr');
      assert.ok(fp.fs>=1&&fp.fs<=3);assert.equal(fp.fcsr,h(fcsr[i]));assert.equal(fp.frm,Number(fcsr[i]>>5n));assert.equal(fp.fflags,Number(fcsr[i]&31n));
      assert.deepEqual(fp.registers,values[i].map(h));const role=i===0||i===6?'parent':'child';
      if(spaces[role])assert.equal(fp.addressSpace,spaces[role]);else spaces[role]=fp.addressSpace;
      console.log('DIRECT_WORKER',JSON.stringify({mode:r.mode,...row}));
    }
    if(c.cancel){assert.ok(r.terminated);assert.equal(r.done,false);console.log('TERMINATED',JSON.stringify({mode:r.mode,identity,noDone:true}));continue;}
    assert.notEqual(spaces.parent,spaces.child);assert.ok(r.done);
    assert.ok(r.phases.includes(c.cold?'Starting xv6…':'Restoring xv6 checkpoint…'));
    const serial=r.serial.replaceAll('\r',''),marker=serial.match(/workbench; echo (__COURSE_[a-z0-9]+__)/)?.[1];assert.ok(marker);assert.ok(serial.split('\n').some(x=>x.trim()===marker));assert.doesNotMatch(serial,/usertrap\(\)/);
    console.log('SUMMARY',JSON.stringify({mode:r.mode,directChecks:7*33,actualSteps:1,samePauseInspections:7,actualGuestReturn:true,distinctAddressSpaces:true,exactBuild:true}));
  }
  const original=output.find(r=>r.mode==='restored').built.fpIdentity,fresh=output.find(r=>r.mode==='fresh-edited').built.fpIdentity;
  assert.notEqual(original.elfSHA256,fresh.elfSHA256);assert.notEqual(original.programSHA256,fresh.programSHA256);
  console.log('FINAL',JSON.stringify({actualDirectWorkerRuns:3,actualRawFprFcsrChecks:693,terminatedFreshRun:true,invalidNoSnapshot:true,defaultUnchanged:true}));
}finally{await browser?.close();server.close();}
