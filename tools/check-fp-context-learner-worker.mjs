// Copyright © 2026 Christopher Snow
// Selected production worker, exact normal learner source; cold and restored.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {once} from "node:events";
import {resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "@playwright/test";
import {contextCases,contextLabels} from "./fp-context-learner-cases.js";
const dir=fileURLToPath(new URL("../site/",import.meta.url));
const source=await readFile(new URL("../content/chapter-8/fp-process-context.s",import.meta.url),"utf8");
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  if(path==="/"){res.writeHead(200,{"Content-Type":"text/html"});res.end("<!doctype html><title>Actual context worker check</title>");return;}
  const file=resolve(dir,"."+path);
  if(!file.startsWith(dir.endsWith(sep)?dir:dir+sep))throw new Error("invalid path");
  const type={".js":"application/javascript",".mjs":"application/javascript",".json":"application/json",".wasm":"application/wasm",".ld":"text/plain"}[extname(file)]??"application/octet-stream";
  res.writeHead(200,{"Content-Type":type});res.end(await readFile(file));
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
server.listen(0,"127.0.0.1");await once(server,"listening");
let browser;
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage();
 await page.goto("http://127.0.0.1:"+server.address().port+"/");
 const result=await page.evaluate(async({fixtures,labels})=>{
  const get=async path=>{const r=await fetch(path);if(!r.ok)throw new Error(path);return new Uint8Array(await r.arrayBuffer());};
  const paths={as:"vendor/binutils/as-new.wasm",ld:"vendor/binutils/ld-new.wasm",objdump:"vendor/binutils/objdump.wasm",compiler:"vendor/compiler/tcc.wasm",runtime:"vendor/runtime/riscv_emu_rust_wasm_bg.wasm",kernel:"images/kernel",disk:"images/fs.img"};
  const prepared=Object.fromEntries(await Promise.all(Object.entries(paths).map(async([k,p])=>[k,await get(p)])));
  prepared.script=await(await fetch("course/user.ld")).text();
  prepared.checkpoint={metadata:await(await fetch("images/boot-checkpoint.json")).json(),bytes:await get("images/boot-checkpoint.bin")};
  const results=[];
  for(const fixture of fixtures)for(const mode of ["cold","restored"]){
   const worker=new Worker("/course/worker.js");
   try{
    const info=await new Promise((yes,no)=>{
     const info={fixture:fixture.name,mode,phases:[],rows:[],serial:"",built:null};
     const timer=setTimeout(()=>no(new Error(fixture.name+" "+mode+" timeout")),90000);
     const fail=m=>{clearTimeout(timer);no(new Error(fixture.name+" "+mode+" "+m));};
     worker.onerror=e=>fail(e.message);
     worker.onmessage=({data:m})=>{
      if(m.type==="error")return fail(m.message);
      if(m.type==="built")info.built={program:m.program,symbols:m.symbols,fpIdentity:m.fpIdentity,elf:Array.from(m.elf),segments:m.segments,data:m.data};
      if(m.type==="phase")info.phases.push(m.message);
      if(m.type==="serial")info.serial+=m.text;
      if(m.type==="snapshot"){
       const i=info.rows.length,label=labels[i],fp=m.state.fpObservation;
       if(!label||!info.built||!fp?.available||fp.pc!==m.pc||fp.pauseId!==m.pauseId||Object.keys(info.built.fpIdentity).some(k=>fp[k]!==info.built.fpIdentity[k]))return fail("missing identity-bound actual snapshot");
       if(BigInt(m.pc)!==BigInt(info.built.symbols.find(s=>s.name===label)?.address))return fail("wrong actual linked PC");
       info.rows.push({label,fp,registers:m.state.registers,memory:m.state.memory});
       worker.postMessage({action:"continue"});
      }
      if(m.type==="done"){clearTimeout(timer);yes(info);}
     };
     worker.postMessage({source:fixture.source,lesson:{id:"source-to-machine",kind:"program",language:"asm",memory:"data"},debug:true,observeUserFp:true,startAtBreakpoint:true,breakpoints:{symbols:labels},prepared:mode==="cold"?{...prepared,checkpoint:null}:prepared});
    });
    results.push(info);
   }finally{worker.terminate();}
  }
  return results;
 },{fixtures:contextCases(source),labels:contextLabels});
 const hash=v=>createHash("sha256").update(v).digest("hex"),runIds=new Set();
 for(const run of result){
  const fixture=contextCases(source).find(f=>f.name===run.fixture);
  assert.equal(run.built.program,fixture.source);assert.equal(run.built.fpIdentity.programSHA256,hash(fixture.source));assert.equal(run.built.fpIdentity.elfSHA256,hash(Uint8Array.from(run.built.elf)));assert.ok(!runIds.has(run.built.fpIdentity.runId));runIds.add(run.built.fpIdentity.runId);
  assert.deepEqual(run.rows.map(r=>r.label),contextLabels);const spaces=[],pids=[];
  for(const [i,row] of run.rows.entries()){
   const expected=[0,1,4].includes(i)?fixture.parent:fixture.child,fp=row.fp;
   assert.equal(fp.registers[0],"0x"+expected[0]);assert.equal(fp.registers[2],"0x"+expected[1]);assert.equal(fp.frm,expected[2]);assert.equal(fp.fflags,expected[3]);assert.equal(BigInt(fp.fcsr),BigInt((expected[2]<<5)|expected[3]));
   assert.equal(fp.pauseId,i+1);spaces.push(fp.addressSpace);pids.push(BigInt(row.registers.s0));
   if(i===4){
    const offset=Number(BigInt(run.built.data)-BigInt(row.memory.address));assert.ok(offset>=0&&offset+4<=row.memory.bytes.length);
    assert.deepEqual(row.memory.bytes.slice(offset,offset+4),[0,0,0,0]);assert.equal(BigInt(row.registers.s1),pids[2]);
   }
   console.log("WORKER",JSON.stringify({fixture:run.fixture,mode:run.mode,label:row.label,pc:fp.pc,space:fp.addressSpace,f0:fp.registers[0],f2:fp.registers[2],frm:fp.frm,fflags:fp.fflags,fcsr:fp.fcsr,pidSlot:row.registers.s0,childSlot:row.registers.s1,identity:run.built.fpIdentity}));
  }
  assert.deepEqual(spaces,[spaces[0],spaces[1],spaces[1],spaces[1],spaces[0]]);assert.notEqual(spaces[0],spaces[1]);
  assert.equal(pids[0],pids[1]);assert.notEqual(pids[0],pids[2]);assert.equal(pids[2],pids[3]);assert.equal(pids[0],pids[4]);
  assert.ok(run.phases.includes(run.mode==="cold"?"Starting xv6…":"Restoring xv6 checkpoint…"));
  const serial=run.serial.replaceAll("\r",""),marker=serial.match(/workbench; echo (__COURSE_[a-z0-9]+__)/)?.[1];
  assert.ok(marker&&serial.split("\n").some(line=>line.trim()===marker));
  console.log("SUMMARY",JSON.stringify({fixture:run.fixture,mode:run.mode,actualNamedPauses:5,distinctAddressSpaces:true,actualGuestReturn:true}));
 }
}finally{await browser?.close();server.close();}
