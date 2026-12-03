// Copyright © 2026 Christopher Snow
// Technical browser test of production course worker, with complete #84
// source, real checkpoint and real guest. No learner route/catalogue changes.
import assert from 'node:assert/strict';
import {readElf} from '../site/course/elf.js';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const dir=fileURLToPath(new URL('../site/',import.meta.url));
const parent=[0x8000000000000000n,0n,0xffffffff3fc00000n,0x7ff8123456789abcn,...Array.from({length:28},(_,i)=>0x3ff0000000000000n+BigInt(i+4)*0x100001n),40n];
const child=[0n,0x8000000000000000n,0xffffffffc0000000n,0x7ff8000012345678n,...Array.from({length:28},(_,i)=>0x4000000000000000n+BigInt(i+4)*0x200003n),97n];
const names=['parent_before_fork','child_inherited','child_checkpoint','child_resumed','parent_resumed'];
const source=await readFile(new URL('../tests/fixtures/runtime-fp-context/all32.s',import.meta.url),'utf8');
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
  const output=await page.evaluate(async ({source,names})=>{
    const get=async path=>{const r=await fetch(path);if(!r.ok)throw new Error(path);return new Uint8Array(await r.arrayBuffer());};
    const paths={as:'vendor/binutils/as-new.wasm',ld:'vendor/binutils/ld-new.wasm',objdump:'vendor/binutils/objdump.wasm',compiler:'vendor/compiler/tcc.wasm',runtime:'vendor/runtime/riscv_emu_rust_wasm_bg.wasm',kernel:'images/kernel',disk:'images/fs.img'};
    const prepared=Object.fromEntries(await Promise.all(Object.entries(paths).map(async([k,p])=>[k,await get(p)])));
    prepared.script=await(await fetch('course/user.ld')).text();
    prepared.checkpoint={metadata:await(await fetch('images/boot-checkpoint.json')).json(),bytes:await get('images/boot-checkpoint.bin')};
    const results=[];
    for(const mode of ['cold','restored']){
      const worker=new Worker('/course/worker.js');
      try{
        const result=await new Promise((yes,no)=>{
          const info={mode,phases:[],snapshots:[],serial:'',built:null,done:false};
          let active=null, group=0;
          const timer=setTimeout(()=>no(new Error(mode+' timeout')),90000);
          const fail=m=>{clearTimeout(timer);no(new Error(mode+': '+m));};
          const bits=bytes=>bytes.reduce((a,v,i)=>a|(BigInt(v)<<BigInt(i*8)),0n).toString(16).padStart(16,'0');
          const collect=(start,end)=>{
            const watches=Array.from({length:end-start},(_,i)=>({id:'fp'+(start+i),base:'lesson_data',offset:(start+i)*8,width:8}));
            worker.postMessage({action:'watches',watches});worker.postMessage({action:'inspect'});
          };
          worker.onerror=e=>fail(e.message);
          worker.onmessage=({data:m})=>{
            if(m.type==='error')fail(m.message);
            if(m.type==='built')info.built={program:m.program,symbols:m.symbols,entry:m.entry,data:m.data,bytes:m.bytes,elf:Array.from(m.elf)};
            if(m.type==='phase')info.phases.push(m.message);
            if(m.type==='serial')info.serial+=m.text;
            if(m.type==='snapshot'){
              if(!active){
                const name=names[info.snapshots.length];
                if(!name)return fail('unexpected extra pause');
                const addr=info.built.symbols.find(s=>s.name===name)?.address;
                if(BigInt(m.pc)!==BigInt(addr))return fail('unexpected actual checkpoint '+m.pc+' '+name);
                if(BigInt(m.state.memory.address)!==BigInt(info.built.data))return fail('wrong actual data address');
                active={name,pc:m.pc,pauseId:m.pauseId,raw:Array.from({length:8},(_,i)=>bits(m.state.memory.bytes.slice(i*8,i*8+8)))};
                group=8;collect(8,16);
              }else{
                if(active.pc!==m.pc||active.pauseId!==m.pauseId)return fail('stale inspection identity');
                const limit=Math.min(group+8,33),samples=m.state.watches;
                if(samples.length!==limit-group)return fail('unexpected watch count');
                for(let i=group;i<limit;i++){
                  const v=samples.find(s=>s.id==='fp'+i);
                  if(!v||BigInt(v.address)!==BigInt(info.built.data)+BigInt(i*8))return fail('wrong raw data watch');
                  active.raw.push(bits(v.bytes));
                }
                group=limit;
                if(group===33){info.snapshots.push(active);active=null;worker.postMessage({action:'continue'});}
                else collect(group,Math.min(group+8,33));
              }
            }
            if(m.type==='done'){info.done=true;clearTimeout(timer);yes(info);}
          };
          worker.postMessage({source,lesson:{id:'source-to-machine',kind:'program',language:'asm',memory:'data'},debug:true,startAtBreakpoint:true,breakpoints:{symbols:names},prepared:mode==='cold'?{...prepared,checkpoint:null}:prepared});
        });
        results.push(result);
      }finally{worker.terminate();}
    }
    return results;
  },{source,names});
  for(const r of output){
    assert.equal(r.built.program,source);
    assert.equal(readElf(r.built.elf).symbols.get('observed').value,r.built.data);
    assert.equal(r.snapshots.length,5);assert.ok(r.done);
    assert.deepEqual(r.snapshots.map(s=>s.name),names);
    assert.deepEqual(r.snapshots.map(s=>s.pauseId),[1,2,3,4,5]);
    const values=[parent,parent,child,child,parent];
    for(let i=0;i<5;i++){assert.deepEqual(r.snapshots[i].raw,values[i].map(v=>v.toString(16).padStart(16,'0')));console.log('ACTUAL_BROWSER',JSON.stringify({mode:r.mode,...r.snapshots[i]}));}
    const serial=r.serial.replaceAll('\r',''),marker=serial.match(/workbench; echo (__COURSE_[a-z0-9]+__)/)?.[1];
    assert.ok(marker);assert.ok(serial.split('\n').some(x=>x.trim()===marker));
    assert.doesNotMatch(serial,/usertrap\(\)/);
    assert.ok(r.phases.includes(r.mode==='cold'?'Starting xv6…':'Restoring xv6 checkpoint…'));
    console.log('SUMMARY',JSON.stringify({mode:r.mode,actualProductionWorker:true,all32PlusFcsrChecks:165,actualGuestCompletion:true,buildMatched:true,actualPauseIdentity:true}));
  }
}finally{await browser?.close();server.close();}
