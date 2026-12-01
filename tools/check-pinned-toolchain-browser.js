// Copyright © 2026 Christopher Snow
// Real Chromium WebAssembly technical fixture. Not the product multi-file worker.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const site=fileURLToPath(new URL('../site/',import.meta.url)),root=new URL('../tests/fixtures/runtime-toolchain-qualification/',import.meta.url);
const src=(d,n)=>readFile(new URL(d+'/'+n,root),'utf8');
const project=async(d,names)=>Object.fromEntries(await Promise.all(names.map(async n=>[n,await src(d,n)])));
const relax=await project('relaxation',['start.s','increment.s']),mixed=await project('mixed',['start.s','calculate.c','add.s']),aggregate=await project('aggregate',['start.s','record.c']),layout=await project('layout',['start.s']);
const cases=[
 {name:'aggregate-exact-blocked',sources:aggregate},
 {name:'relax-off',sources:relax,relaxAsm:true,relaxLink:false,pause:'call_site'},
 {name:'relax-on',sources:relax,relaxAsm:true,relaxLink:true,pause:'call_site'},
 {name:'layout',sources:layout,script:await src('layout','layout.ld'),pause:'before_store'},
 {name:'mixed',sources:mixed}
];
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Toolchain technical test</title>');return;}
  if(pathname==='/__technical_worker.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end(await readFile(new URL('browser-worker.js',root)));return;}
  const file=resolve(site,'.'+pathname);if(!file.startsWith(site.endsWith(sep)?site:site+sep))throw new Error('invalid path');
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
  const paths={as:'vendor/binutils/as-new.wasm',ld:'vendor/binutils/ld-new.wasm',compiler:'vendor/compiler/tcc.wasm',runtime:'vendor/runtime/riscv_emu_rust_wasm_bg.wasm',kernel:'images/kernel',disk:'images/fs.img'};
  const assets=Object.fromEntries(await Promise.all(Object.entries(paths).map(async([k,p])=>[k,await get(p)])));
  assets.script=await(await fetch('course/user.ld')).text();
  assets.checkpoint={metadata:await(await fetch('images/boot-checkpoint.json')).json(),bytes:await get('images/boot-checkpoint.bin')};
  const worker=new Worker('/__technical_worker.js');try{return await new Promise((yes,no)=>{
   const timer=setTimeout(()=>no(new Error('technical worker timed out')),120000);
   worker.onerror=e=>{clearTimeout(timer);no(new Error(e.message));};
   worker.onmessage=({data})=>{clearTimeout(timer);if(data.error)no(new Error(data.error));else yes(data.results);};
   worker.postMessage({assets,cases});
  });}finally{worker.terminate();}
 },cases);
 const hash=x=>createHash('sha256').update(x).digest('hex');
 for(const [i,r] of output.entries()){
  const c=cases[i];assert.equal(r.name,c.name);
  assert.deepEqual(r.sourceHashes,Object.fromEntries(Object.entries(c.sources).map(([k,s])=>[k,hash(s)])));
  assert.equal(Object.keys(r.objectHashes).length,Object.keys(c.sources).length);
  if(i===0){assert.notEqual(r.status,0);assert.match(r.logs,/undefined reference to [`']?memset/);}
  else{assert.equal(r.status,0,r.logs);assert.ok(r.restored);assert.ok(r.done);assert.doesNotMatch(r.serial,/usertrap\(\)/);
   if(r.name.startsWith('relax')){
    assert.equal(BigInt(r.returnHere)-BigInt(r.call),r.name==='relax-on'?4n:8n);
    assert.equal(r.afterCall.pc,r.target);assert.equal(r.afterCall.ra,r.returnHere);assert.equal(r.returned.pc,r.returnHere);assert.equal(r.after.s1,'0x8');
   }else if(r.name==='layout'){
    assert.equal(r.before.t0,'0x12000');assert.equal(r.before.t1,'0x12008');assert.deepEqual(r.bufferBefore,Array(16).fill(0));assert.deepEqual(r.bufferAfter,[19,...Array(15).fill(0)]);
   }else assert.equal(r.after.s1,'0xf');
  }
  console.log('BROWSER_TECHNICAL',JSON.stringify({...r,serial:r.serial?.split('\n').slice(-4).join('\n')}));
 }
 assert.deepEqual(output[1].objectHashes,output[2].objectHashes);
 console.log('SUMMARY',JSON.stringify({exactAggregateBlocked:true,actualBrowserTechnicalProjects:4,actualRestoredGuestReturns:4,productionMultiFileUI:false}));
}finally{await browser?.close();server.close();}
