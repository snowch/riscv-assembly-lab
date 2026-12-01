// Copyright © 2026 Christopher Snow
// Chromium actual pinned GNU WASM + real bare-metal CPU, no product UI.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=fileURLToPath(new URL('../site/',import.meta.url));
const fixture=new URL('../tests/fixtures/runtime-baremetal-qualification/',import.meta.url);
const worker=await readFile(new URL('./baremetal-browser-worker.js',import.meta.url),'utf8');
const server=createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Technical bare-metal target</title>');return;}
  if(path==='/technical-baremetal-worker.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end(worker);return;}
  const file=resolve(root,'.'+path);if(!file.startsWith(root.endsWith(sep)?root:root+sep))throw Error('bad path');
  const type={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.wasm':'application/wasm'}[extname(file)]??'application/octet-stream';
  res.writeHead(200,{'Content-Type':type});res.end(await readFile(file));
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
const ids=['boot-print','startup-storage','linker-placement','mmio-poll','timer-compare','trap-save-restore','uart-timer-counter'];
const cases=[];
for(const unit of ids)cases.push({unit,label:'starter',source:await readFile(new URL(unit+'/lesson.s',fixture),'utf8'),script:await readFile(new URL(unit+'/lab.ld',fixture),'utf8')});
const add=(unit,label,edit)=>{const c=cases.find(x=>x.unit===unit);cases.push({...c,label,source:edit(c.source)});};
add('boot-print','empty',s=>s.replace('Hello, UART!\\n',''));
add('boot-print','fresh',s=>s.replace('Hello, UART!\\n','RV64\\n'));
add('mmio-poll','fresh',s=>s.replace('li a0,65','li a0,90'));
add('timer-compare','delta-zero',s=>s.replace('DELTA,10000','DELTA,0'));
add('timer-compare','delta-large',s=>s.replace('DELTA,10000','DELTA,100000'));
const trap=cases.find(x=>x.unit==='trap-save-restore');
cases.push({...trap,label:'omitted-restore',source:await readFile(new URL('trap-save-restore/lesson-omit-restore.s',fixture),'utf8')});
for(const n of [0,1,5,9])add('uart-timer-counter','count-'+n,s=>s.replace('COUNT,3','COUNT,'+n));
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;try{
 browser=await chromium.launch({headless:true});console.log('CHROMIUM',browser.version());
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/');
 const results=await page.evaluate(async cases=>{
  const out=[];
  for(const c of cases){const w=new Worker('/technical-baremetal-worker.js');try{out.push(await new Promise(yes=>{
   const timer=setTimeout(()=>yes({unit:c.unit,label:c.label,error:'bounded worker timeout'}),15000);
   w.onerror=e=>{clearTimeout(timer);yes({unit:c.unit,label:c.label,error:e.message});};
   w.onmessage=({data})=>{clearTimeout(timer);yes(data);};w.postMessage(c);
  }));}finally{w.terminate();}}
  return out;
 },cases);
 let pass=0;const blocked=[];
 for(const r of results){
  try{
   if(r.error)throw Error(r.error);
   const c=cases.find(x=>x.unit===r.unit&&x.label===r.label),n=x=>BigInt(r.registers['x'+x]),info=r.info;
   assert.equal(BigInt(r.entryPC),0x80000000n);assert.ok(r.actualCheckpoint);
   const serial=Buffer.from(r.serialHex,'hex').toString();
   switch(r.unit){
    case 'boot-print':assert.equal(n(8),n(9));assert.equal(n(2)%16n,0n);assert.equal(serial,r.label==='empty'?'':r.label==='fresh'?'RV64\n':'Hello, UART!\n');break;
    case 'startup-storage':assert.deepEqual([n(8),n(9),n(18)],[0x1122334455667788n,0n,0n]);break;
    case 'linker-placement':assert.equal(n(7),0x123456789abcdef0n);assert.equal(n(28),n(7));break;
    case 'mmio-poll':assert.equal(BigInt(info.mask),0x20n);assert.equal(BigInt(info.writeAddress),0x10000000n);assert.equal(info.writeByte,r.label==='fresh'?90:65);assert.equal(serial,r.label==='fresh'?'Z\n':'A\n');break;
    case 'timer-compare':assert.equal(BigInt(info.compare)-BigInt(info.mtimeStart),BigInt(c.source.match(/DELTA,(\d+)/)[1]));assert.ok(BigInt(info.mtimeObserved)>=BigInt(info.compare));
     assert.equal(info.readback.error,0);assert.equal(info.readback.value,info.compare);assert.equal(info.disarmedReadback.error,0);assert.equal(BigInt(info.disarmedReadback.value),2n**64n-1n);break;
    case 'trap-save-restore':assert.equal(BigInt(info.mcause),0x8000000000000007n);assert.equal(info.resumedPC,info.mepc);
     assert.deepEqual(info.saved.map(x=>x.error),[0,0,0,0]);assert.deepEqual(info.saved.map(x=>x.value),info.incoming);
     assert.equal(n(8),1n);assert.equal(n(6),0x5678n);assert.equal(n(7),8n);if(r.label==='omitted-restore')assert.notEqual(n(5),0x1234n);else assert.equal(n(5),0x1234n);break;
    case 'uart-timer-counter':{const count=Number(c.source.match(/COUNT,(\d+)/)[1]);assert.equal(info.actualIrqEntries,count);assert.equal(n(8),BigInt(count));assert.equal(n(9),BigInt(count));assert.equal(serial,Array.from({length:count},(_,i)=>i+1+'\n').join(''));break;}
   }
   pass++;console.log('BROWSER',JSON.stringify(r));
  }catch(error){blocked.push({unit:r.unit,label:r.label,error:String(error)});console.log('BROWSER_BLOCKED',JSON.stringify({...r,assertion:String(error)}));}
 }
 console.log('SUMMARY',JSON.stringify({actualBrowserPassed:pass,total:results.length,blocked,directElfEntryNotBootRom:true}));
 if(blocked.length)process.exitCode=1;
}finally{await browser?.close();server.close();}
