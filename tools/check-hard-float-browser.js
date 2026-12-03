// Copyright © 2026 Christopher Snow
// Actual pinned separate-file compiler/linker and runtime in Chromium.
// Dedicated technical harness, not product course worker or learner UI.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {compileObject} from '../site/course/compiler.js';
import {buildProgram} from '../site/build.js';
import {assets,factories} from './course-runner.js';
const dir=fileURLToPath(new URL('../site/',import.meta.url));
const source=await readFile(new URL('../tests/fixtures/runtime-hard-float/caller.s',import.meta.url),'utf8');
const csource=await readFile(new URL('../tests/fixtures/runtime-hard-float/bridge.c',import.meta.url),'utf8');
const worker=await readFile(new URL('./hard-float-browser-worker.js',import.meta.url),'utf8');
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Technical C ABI test</title>');return;}
  if(path==='/technical-abi-worker.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end(worker);return;}
  const file=resolve(dir,'.'+path);if(!file.startsWith(dir.endsWith(sep)?dir:dir+sep))throw new Error('bad path');
  const type={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.wasm':'application/wasm','.ld':'text/plain'}[extname(file)]??'application/octet-stream';
  res.writeHead(200,{'Content-Type':type});res.end(await readFile(file));
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
const h=x=>'0x'+BigInt.asUintN(64,BigInt(x)).toString(16).padStart(16,'0');
const hash=x=>createHash('sha256').update(x).digest('hex');
const raw=n=>{const b=new ArrayBuffer(8),v=new DataView(b);v.setFloat64(0,n,true);return h(v.getBigUint64(0,true));};
const cases=[
 {mode:'cold',a:1.5,b:2},
 {mode:'restored',a:-2,b:.5},
].map(c=>({...c,source:source.replace('li t0,0x3ff8000000000000\n    fmv.d.x fa0,t0','li t0,'+raw(c.a)+'\n    fmv.d.x fa0,t0').replace('li t0,0x4000000000000000\n    fmv.d.x fa1,t0','li t0,'+raw(c.b)+'\n    fmv.d.x fa1,t0')}));
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;try{
 browser=await chromium.launch({headless:true});console.log('CHROMIUM',browser.version());
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/');
 const results=await page.evaluate(async ({cases,csource})=>{
  const out=[];
  for(const c of cases){
   const w=new Worker('/technical-abi-worker.js');
   try{out.push(await new Promise((yes,no)=>{
    const timer=setTimeout(()=>no(new Error('worker timeout')),90000);
    w.onerror=e=>{clearTimeout(timer);no(new Error(e.message));};
    w.onmessage=({data})=>{clearTimeout(timer);if(data.error)no(new Error(data.error));else yes(data);};
    w.postMessage({mode:c.mode,source:c.source,csource});
   }));}finally{w.terminate();}
  }
  return out;
 },{cases,csource});
 const obj=await compileObject(assets.compiler,csource,'bridge.c');
 for(const r of results){
  const c=cases.find(c=>c.mode===r.mode);
  const b=await buildProgram(c.source,{...assets,debug:true,objects:{'bridge.o':obj.bytes}},factories,'caller.s');
  assert.equal(r.objectSHA256,hash(obj.bytes));assert.equal(r.objectFlags&6,4);
  assert.equal(r.elfSHA256,hash(b.elf));assert.equal(r.sourceSHA256,hash(c.source));assert.equal(r.csourceSHA256,hash(csource));
  assert.equal(r.restored,c.mode==='restored');assert.ok(r.done);assert.doesNotMatch(r.serial,/usertrap\(\)/);
  const [before,enter,saved,ret,after]=r.rows;
  assert.equal(before.fa0,raw(c.a));assert.equal(before.fa1,raw(c.b));assert.equal(before.fs0,raw(7));assert.equal(before.fs1,raw(-0));
  assert.equal(enter.fa0,before.fa0);assert.equal(enter.fa1,before.fa1);
  assert.equal(BigInt(enter.sp)%16n,0n);assert.equal(BigInt(saved.sp),BigInt(enter.sp)-16n);assert.equal(r.savedFs0,enter.fs0);
  assert.equal(ret.sp,enter.sp);assert.equal(ret.fs0,enter.fs0);assert.equal(ret.fa0,raw(c.a*c.b+c.b));
  assert.equal(ret.fa1,'0x7ff8123456789abc');assert.equal(ret.ft0,ret.fa1);
  assert.equal(after.sp,before.sp);assert.equal(after.ra,after.pc);assert.equal(after.s2,before.s2);
  assert.equal(after.fs0,before.fs0);assert.equal(after.fs1,before.fs1);assert.equal(after.fa0,raw(c.a*c.b+2*c.b));
  console.log('ACTUAL_BROWSER_ABI',JSON.stringify({...r,serial:undefined}));
 }
 console.log('SUMMARY',JSON.stringify({actualBrowserCases:results.length,actualDirectBoundaries:results.length*5,objectAndElfIdentity:true,actualGuestReturn:true}));
}finally{await browser?.close();server.close();}
