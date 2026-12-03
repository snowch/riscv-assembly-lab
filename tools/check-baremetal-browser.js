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
  if(path==='/vendor/runtime/riscv_emu_rust_wasm_bg.wasm'&&process.env.RISCV_WASM_OVERRIDE){res.writeHead(200,{'Content-Type':'application/wasm'});res.end(await readFile(process.env.RISCV_WASM_OVERRIDE));return;}
  if(path==='/technical-baremetal-worker.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end(worker);return;}
  const file=resolve(root,'.'+path);if(!file.startsWith(root.endsWith(sep)?root:root+sep))throw Error('bad path');
  const type={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.wasm':'application/wasm'}[extname(file)]??'application/octet-stream';
  res.writeHead(200,{'Content-Type':type});res.end(await readFile(file));
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
const ids=['boot-print','startup-storage','linker-placement','mmio-poll','timer-compare','trap-save-restore','uart-timer-counter','timer-pending-state','single-hart-lr-regression'];
const cases=[];
for(const unit of ids)cases.push({unit,label:'starter',source:await readFile(new URL(unit+'/lesson.s',fixture),'utf8'),script:await readFile(new URL(unit+'/lab.ld',fixture),'utf8')});
const add=(unit,label,edit)=>{const c=cases.find(x=>x.unit===unit);cases.push({...c,label,source:edit(c.source)});};
add('boot-print','empty',s=>s.replace('Hello, UART!\\n',''));
add('boot-print','fresh',s=>s.replace('Hello, UART!\\n','RV64\\n'));
add('mmio-poll','fresh',s=>s.replace('li a0,65','li a0,90'));
for(const v of [7,-1])add('single-hart-lr-regression','counter-'+v,s=>s.replace('counter: .dword 0','counter: .dword '+v));
add('timer-pending-state','past-one',s=>s.replace('    sd zero,0(t1)','    li t4,1\n    sd t4,0(t1)'));
add('timer-compare','delta-zero',s=>s.replace('DELTA,10000','DELTA,0'));
add('timer-compare','delta-large',s=>s.replace('DELTA,10000','DELTA,100000'));
const trap=cases.find(x=>x.unit==='trap-save-restore');
const faulty=await readFile(new URL('trap-save-restore/lesson-omit-restore.s',fixture),'utf8');
cases.push({...trap,label:'fault-omitted-t2',source:faulty});
cases.push({...trap,label:'repaired',source:faulty.replace('    ld t1,8(sp)\n','    ld t1,8(sp)\n    ld t2,16(sp)\n')});
for(const [a,b,d] of [[7,9,1000],[-1,0,10000],[0x55,0xaa,100000]]){
 for(const [label,body] of [['fresh',trap.source],['fault',faulty]])cases.push({...trap,label:label+'-'+a+'-'+b+'-'+d,source:body.replace('li t0,0x1234','li t0,'+a).replace('li t1,0x5678','li t1,'+b).replace('DELTA,10000','DELTA,'+d)});
}
const counter=cases.find(x=>x.unit==='uart-timer-counter');
cases.push({...counter,label:'stalled-missing-increment',source:await readFile(new URL('uart-timer-counter/lesson-repair-exercise.s',fixture),'utf8')});
for(const n of [0,1,5,9])add('uart-timer-counter','count-'+n,s=>s.replace('COUNT,3','COUNT,'+n));
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;try{
 browser=await chromium.launch({headless:true});console.log('CHROMIUM',browser.version());
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/');
 let selected=process.env.RISCV_BAREMETAL_CASE?cases.filter(x=>x.unit===process.env.RISCV_BAREMETAL_CASE):cases;
 if(process.env.RISCV_BAREMETAL_TRAP_MATRIX){
  selected=[];
  const repaired=faulty.replace('    ld t1,8(sp)\n','    ld t1,8(sp)\n    ld t2,16(sp)\n');
  for(const [a,b] of [[0x1234,0x5678],[7,9],[-1,0],[0x55,0xaa]])for(const d of [1000,10000,100000])for(const [role,body] of [['starter',trap.source],['fault',faulty],['repaired',repaired]])selected.push({...trap,label:role+'-'+a+'-'+b+'-'+d,source:body.replace('li t0,0x1234','li t0,'+a).replace('li t1,0x5678','li t1,'+b).replace('DELTA,10000','DELTA,'+d)});
 }
 assert.ok(selected.length);
 const results=await page.evaluate(async cases=>{
  const out=[];
  for(const c of cases){const w=new Worker('/technical-baremetal-worker.js');try{out.push(await new Promise(yes=>{
   const timer=setTimeout(()=>yes({unit:c.unit,label:c.label,error:'bounded worker timeout'}),15000);
   w.onerror=e=>{clearTimeout(timer);yes({unit:c.unit,label:c.label,error:e.message});};
   w.onmessage=({data})=>{clearTimeout(timer);yes(data);};w.postMessage(c);
  }));}finally{w.terminate();}}
  return out;
 },selected);
 let pass=0;const blocked=[];
 for(const r of results){
  try{
   if(r.error)throw Error(r.error);
   const c=selected.find(x=>x.unit===r.unit&&x.label===r.label),n=x=>BigInt(r.registers['x'+x]),info=r.info;
   assert.equal(BigInt(r.entryPC),0x80000000n);
   if(r.label==='stalled-missing-increment'){assert.equal(r.actualCheckpoint,false);assert.equal(r.info.actualIrqEntries,8);assert.ok(r.info.boundedNoResult);assert.equal(r.serialHex,'');pass++;console.log('BROWSER_STALLED',JSON.stringify(r));continue;}
   assert.ok(r.actualCheckpoint);
   const serial=Buffer.from(r.serialHex,'hex').toString();
   switch(r.unit){
    case 'boot-print':assert.equal(n(8),n(9));assert.equal(n(2)%16n,0n);assert.equal(serial,r.label==='empty'?'':r.label==='fresh'?'RV64\n':'Hello, UART!\n');break;
    case 'startup-storage':assert.deepEqual([n(8),n(9),n(18)],[0x1122334455667788n,0n,0n]);break;
    case 'linker-placement':assert.equal(n(7),0x123456789abcdef0n);assert.equal(n(28),n(7));break;
    case 'mmio-poll':assert.equal(BigInt(info.mask),0x20n);assert.equal(BigInt(info.writeAddress),0x10000000n);assert.equal(info.writeByte,r.label==='fresh'?90:65);assert.equal(serial,r.label==='fresh'?'Z\n':'A\n');break;
    case 'timer-compare':assert.equal(BigInt(info.compare)-BigInt(info.mtimeStart),BigInt(c.source.match(/DELTA,(\d+)/)[1]));assert.ok(BigInt(info.mtimeObserved)>=BigInt(info.compare));
     assert.equal(info.readback.error,0);assert.equal(info.readback.value,info.compare);assert.equal(info.disarmedReadback.error,0);assert.equal(BigInt(info.disarmedReadback.value),2n**64n-1n);break;
    case 'single-hart-lr-regression':{const initial=BigInt.asUintN(64,BigInt(c.source.match(/counter: .dword (-?\d+)/)[1])),expected=BigInt.asUintN(64,initial+1n);assert.equal(n(8),0n);assert.equal(n(7),initial);assert.equal(n(28),expected);assert.equal(n(29),0n);assert.equal(n(30),expected);assert.equal(info.counterReadback.error,0);assert.equal(BigInt(info.counterReadback.value),expected);break;}
    case 'timer-pending-state':{const pending=[8,9,18,19,20,21,22].map(i=>Boolean(n(i)&0x80n));assert.deepEqual(pending,[true,false,true,true,false,true,false]);assert.equal(n(12)&8n,0n);assert.equal(n(13)&0x80n,0x80n);assert.ok(n(14)>n(15));assert.equal(n(16)>>32n,0xffffffffn);assert.equal(n(25),n(23));assert.ok(n(24)>=n(23));assert.equal(n(26)&0x80n,0n);assert.equal(info.compareReadback.error,0);assert.equal(BigInt(info.compareReadback.value),2n**64n-1n);assert.ok(BigInt(info.pendingProbes.initial.mip)&0x80n);assert.equal(BigInt(info.pendingProbes.future.mip)&0x80n,0n);assert.ok(BigInt(info.pendingProbes.future.mtime.value)<BigInt(info.pendingProbes.future.compare.value));break;}
    case 'trap-save-restore':assert.equal(BigInt(info.mcause),0x8000000000000007n);assert.equal(info.resumedPC,info.mepc);
     assert.deepEqual(info.saved.map(x=>x.error),[0,0,0,0]);assert.deepEqual(info.saved.map(x=>x.value),info.incoming);
     assert.equal(n(8),1n);
     const a=BigInt.asUintN(64,BigInt(c.source.match(/li t0,([^\n]+)\n    li t1,/)[1])),b=BigInt.asUintN(64,BigInt(c.source.match(/li t1,([^\n]+)\n    li t2,8/)[1]));
     assert.equal(n(5),a);assert.equal(n(6),b);assert.equal(n(7),r.label.startsWith('fault')?2n**64n-1n:8n);
     assert.equal(BigInt(info.saved[2].value),8n);assert.equal(BigInt(info.preMret[2]),n(7));assert.equal(BigInt(info.resumed[2]),n(7));break;
    case 'uart-timer-counter':{const count=Number(c.source.match(/COUNT,(\d+)/)[1]);assert.equal(info.actualIrqEntries,count);assert.equal(info.postDisarmIrq,false);assert.equal(n(8),BigInt(count));assert.equal(n(9),BigInt(count));assert.equal(serial,Array.from({length:count},(_,i)=>i+1+'\n').join(''));break;}
   }
   pass++;console.log('BROWSER',JSON.stringify(r));
  }catch(error){blocked.push({unit:r.unit,label:r.label,error:String(error)});console.log('BROWSER_BLOCKED',JSON.stringify({...r,assertion:String(error)}));}
 }
 console.log('SUMMARY',JSON.stringify({actualBrowserPassed:pass,total:results.length,blocked,directElfEntryNotBootRom:true}));
 if(blocked.length)process.exitCode=1;
}finally{await browser?.close();server.close();}
