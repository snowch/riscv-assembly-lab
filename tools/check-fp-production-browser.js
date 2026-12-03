// Copyright © 2026 Christopher Snow
// Combined candidate: actual production course worker with all strict FP
// snapshots. No product edits, direct FPR observation or UI approval.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const run=promisify(execFile),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const dir=fileURLToPath(new URL('../site/',import.meta.url));
const cases=[];
const stage3Only=process.argv.includes('--stage3-only');
const suites=stage3Only?[['check-fp-lesson-ops.js','runtime-fp-lesson-ops','scalar.s',154]]:[['check-fp-representation.js','runtime-fp-representation','program.s',56],['check-fp-division.js','runtime-fp-division','program.s',134]];
for(const [tool,fixture,filename,count] of suites){
 const {stdout}=await run(process.execPath,[fileURLToPath(new URL(tool,import.meta.url)),'--expectations-only'],{timeout:60000});
 const expected=JSON.parse(stdout);assert.equal(expected.length,count);
 const source=await readFile(new URL('../tests/fixtures/'+fixture+'/'+filename,import.meta.url),'utf8');
 cases.push({fixture,source,expected});
}
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Production FP worker technical replay</title>');return;}
  const file=resolve(dir,'.'+pathname);
  if(!file.startsWith(dir.endsWith(sep)?dir:dir+sep))throw new Error('invalid path');
  const type={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.wasm':'application/wasm','.ld':'text/plain'}[extname(file)]??'application/octet-stream';
  const bytes=await readFile(file);res.writeHead(200,{'Content-Type':type});res.end(bytes);
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;try{
 browser=await chromium.launch({headless:true});console.log('CHROMIUM',browser.version());
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/');
 const output=await page.evaluate(async cases=>{
  const get=async path=>{const r=await fetch(path);if(!r.ok)throw new Error(path);return new Uint8Array(await r.arrayBuffer());};
  const paths={as:'vendor/binutils/as-new.wasm',ld:'vendor/binutils/ld-new.wasm',objdump:'vendor/binutils/objdump.wasm',compiler:'vendor/compiler/tcc.wasm',runtime:'vendor/runtime/riscv_emu_rust_wasm_bg.wasm',kernel:'images/kernel',disk:'images/fs.img'};
  const prepared=Object.fromEntries(await Promise.all(Object.entries(paths).map(async([k,p])=>[k,await get(p)])));
  prepared.script=await(await fetch('course/user.ld')).text();
  prepared.checkpoint={metadata:await(await fetch('images/boot-checkpoint.json')).json(),bytes:await get('images/boot-checkpoint.bin')};
  const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  const results=[];
  for(const c of cases){
   const worker=new Worker('/course/worker.js');
   try{
    const result=await new Promise((yes,no)=>{
     const info={fixture:c.fixture,phases:[],snapshots:[],serial:'',program:null,symbols:null,elf:null};
     const timer=setTimeout(()=>no(new Error('worker timeout '+c.fixture+' after '+info.snapshots.length)),180000);
     const fail=m=>{clearTimeout(timer);no(new Error(m));};
     worker.onerror=e=>fail(e.message);
     worker.onmessage=({data:m})=>{
      if(m.type==='error')fail(m.message);
      if(m.type==='built'){info.program=m.program;info.symbols=m.symbols;info.elf=m.elf;}
      if(m.type==='phase')info.phases.push(m.message);
      if(m.type==='serial')info.serial+=m.text;
      if(m.type==='snapshot'){
       const expected=c.expected[info.snapshots.length];
       if(!expected){fail('Unexpected extra snapshot');return;}
       const regs=(expected.registerNames??['t1','t2','t3','t5']).map(r=>m.state.registers[r]);
       const bytes=m.state.memory.bytes.slice(expected.offset,expected.offset+expected.bytes.length);
       info.snapshots.push({pc:m.pc,pauseId:m.pauseId,regs,bytes});
       worker.postMessage({action:'continue'});
      }
      if(m.type==='done'){clearTimeout(timer);yes(info);}
     };
     worker.postMessage({source:c.source,lesson:{id:'source-to-machine',kind:'program',language:'asm',memory:'data'},debug:true,startAtBreakpoint:true,breakpoints:{symbols:c.expected.map(x=>x.symbol)},prepared});
    });
    result.elfSha256=await digest(result.elf);delete result.elf;results.push(result);
   }finally{worker.terminate();}
  }
  return results;
 },cases);
 for(const [i,r] of output.entries()){
  const c=cases[i];assert.equal(r.fixture,c.fixture);assert.equal(r.program,c.source);
  assert.ok(r.phases.includes('Restoring xv6 checkpoint…'),'actual checkpoint restored');
  assert.equal(r.snapshots.length,c.expected.length);
  assert.doesNotMatch(r.serial,/usertrap\(\)/);
  const serial=r.serial.replaceAll('\r','');
  const token=serial.match(/workbench; echo (__COURSE_[a-z0-9]+__)/)?.[1];
  assert.ok(token,'actual shell command');assert.ok(serial.includes('\n'+token+'\n'),'actual shell return token');

  const symbols=new Map(r.symbols.map(s=>[s.name,BigInt(s.address)]));
  console.log('BROWSER_BUILD',JSON.stringify({fixture:r.fixture,sourceSha256:hash(c.source),elfSha256:r.elfSha256,checkpointRestored:true,done:true,actualShellReturn:true}));
  for(const [j,s] of r.snapshots.entries()){
   const e=c.expected[j];assert.equal(BigInt(s.pc),symbols.get(e.symbol),e.name);
   assert.equal(s.pauseId,j+1);assert.deepEqual(s.regs,e.regs,e.name);assert.deepEqual(s.bytes,e.bytes,e.name);
   console.log('BROWSER_FP',e.name,JSON.stringify(s));
  }
 }
 console.log('SUMMARY',JSON.stringify({actualBrowserProductionWorker:output.length,actualFpSnapshots:output.reduce((n,x)=>n+x.snapshots.length,0),checkpointRestored:output.length,actualContinueDone:output.length,rawFprDirect:false}));
}finally{await browser?.close();server.close();}
