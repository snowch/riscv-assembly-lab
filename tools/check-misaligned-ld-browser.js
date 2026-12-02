// Copyright © 2026 Christopher Snow
// Technical browser test of the production course worker, with complete #86
// source, real checkpoint and real guest. No learner route/catalogue changes.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const dir=fileURLToPath(new URL('../site/',import.meta.url));
const source=await readFile(new URL('../tests/fixtures/runtime-misaligned-ld/program.s',import.meta.url),'utf8');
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
  const output=await page.evaluate(async ({source})=>{
    const get=async path=>{const r=await fetch(path);if(!r.ok)throw new Error('missing '+path);return new Uint8Array(await r.arrayBuffer());};
    const paths={as:'vendor/binutils/as-new.wasm',ld:'vendor/binutils/ld-new.wasm',objdump:'vendor/binutils/objdump.wasm',compiler:'vendor/compiler/tcc.wasm',runtime:'vendor/runtime/riscv_emu_rust_wasm_bg.wasm',kernel:'images/kernel',disk:'images/fs.img'};
    const prepared=Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([name,path])=>[name,await get(path)])));
    prepared.script=await (await fetch('course/user.ld')).text();
    prepared.checkpoint={metadata:await (await fetch('images/boot-checkpoint.json')).json(),bytes:await get('images/boot-checkpoint.bin')};
    const results=[];
    for(const offset of [1,4,7,8,12]){
      const worker=new Worker('/course/worker.js');
      try{
        const p=source.replace('li t1, 8','li t1, '+offset);
        const result=await new Promise((yes,no)=>{
          const info={offset,phases:[],snapshots:[],serial:'',program:null};
          const timer=setTimeout(()=>no(new Error('worker timeout '+offset)),45000);
          const fail=message=>{clearTimeout(timer);no(new Error(message));};
          worker.onerror=e=>fail(e.message);
          worker.onmessage=({data:m})=>{
            if(m.type==='error')fail(m.message);
            if(m.type==='built')info.program=m.program;
            if(m.type==='phase')info.phases.push(m.message);
            if(m.type==='serial')info.serial+=m.text;
            if(m.type==='snapshot'){
              info.snapshots.push({pc:m.pc,pauseId:m.pauseId,registers:m.state.registers,memory:m.state.memory,trace:m.trace});
              if(info.snapshots.length===1)worker.postMessage({action:'step'});
              else if(info.snapshots.length===2)worker.postMessage({action:'continue'});
              else fail('unexpected third snapshot');
            }
            if(m.type==='done'){clearTimeout(timer);yes(info);}
          };
          worker.postMessage({source:p,lesson:{id:'source-to-machine',kind:'program',language:'asm',memory:'data'},debug:true,startAtBreakpoint:true,breakpoints:{symbols:['inspect_address']},requiredResult:true,prepared});
        });
        results.push(result);
      }finally{worker.terminate();}
    }
    return results;
  },{source});
  for(const r of output){
    const n=r.offset,[before,after]=r.snapshots,expect=Array.from({length:8},(_,i)=>n+i+1).reduce((v,x,i)=>v|BigInt(x)<<BigInt(i*8),0n);
    assert.equal(r.program,source.replace('li t1, 8','li t1, '+n));
    assert.ok(r.phases.includes('Restoring xv6 checkpoint…'),'actual checkpoint restore');
    assert.equal(r.snapshots.length,2);
    assert.equal(before.registers.t2,'0xffffffffffffffff');
    assert.equal(BigInt(before.registers.t4),0x11000n+BigInt(n));
    assert.equal(BigInt(before.registers.t3),BigInt(n%8));
    assert.equal(BigInt(after.registers.t2),expect);
    assert.equal(after.registers.t4,before.registers.t4);
    assert.equal(BigInt(after.pc)-BigInt(before.pc),4n);assert.equal(after.pauseId,before.pauseId+1);
    assert.match(after.trace.instruction,/ld\b/i);assert.doesNotMatch(r.serial,/usertrap\(\)/);
    assert.deepEqual(before.memory.bytes.slice(0,24),Array.from({length:24},(_,i)=>i+1));
    assert.deepEqual(after.memory.bytes,before.memory.bytes);
    console.log('BROWSER_WORKER',JSON.stringify({offset:n,before:{pc:before.pc,t2:before.registers.t2},after:{pc:after.pc,t2:after.registers.t2},sample:after.trace,checkpointRestored:true,done:true}));
  }
  console.log('SUMMARY',JSON.stringify({actualBrowserProductionWorker:output.length,checkpointRestored:output.length,actualContinueDone:output.length}));
}finally{await browser?.close();server.close();}
