// Copyright © 2026 Christopher Snow
// Actual normal arithmetic on the selected cumulative shared worker.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
const files=async(id,entry="lesson.s")=>Promise.all([entry,"lab.ld"].map(async name=>({name,source:await readFile(new URL("../../content/chapter-10/"+id+"/"+name,import.meta.url),"utf8")})));
test("selected HartPair worker ordinary positive cases preserve actual peer and shared observations",async({page})=>{
 test.setTimeout(90000);
 const cases=[{id:"two-harts-shared-word",files:await files("two-harts-shared-word"),final:1},{id:"atomic-add",files:await files("atomic-add"),final:2},{id:"atomic-add",files:await files("atomic-add"),final:13}];
 cases[2].files[0].source=cases[2].files[0].source.replace(".equ COUNT,1",".equ COUNT,3").replace("counter: .dword 0","counter: .dword 7");
 cases.push({id:"reservation-retry",files:await files("reservation-retry"),final:2});
 const entry="lesson-failure-diagnostic.s";
 cases.push({id:"reservation-retry",entry,files:await files("reservation-retry",entry),final:42,diagnostic:true});
 await page.route("**/__hartpair_test__",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Shared worker</title>"}));await page.goto("/__hartpair_test__");
 const rows=await page.evaluate(async cases=>{
  const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return new Uint8Array(await r.arrayBuffer());};
  const prepared=Object.fromEntries(await Promise.all(Object.entries({as:"/vendor/binutils/as-new.wasm",ld:"/vendor/binutils/ld-new.wasm",objdump:"/vendor/binutils/objdump.wasm",compiler:"/vendor/compiler/tcc.wasm",runtime:"/vendor/runtime/riscv_emu_rust_wasm_bg.wasm"}).map(async([k,p])=>[k,await get(p)])));
  prepared.cacheKey="pair-"+crypto.randomUUID();prepared.script="not the visible script";
  const result=[];
  for(const c of cases){
   const row=await new Promise((resolve,reject)=>{
    const w=new Worker("/course/worker.js"),timer=setTimeout(()=>fail(Error("worker timeout")),25000);
    const fail=e=>{clearTimeout(timer);w.terminate();reject(e);};
    let built,first,selected,step,final,peer,phase=0;
    w.onerror=e=>fail(Error(e.message));
    const send=(action,more={})=>w.postMessage({action,projectOperation:1,...more});
    w.onmessage=({data:m})=>{try{
     if(m.type==="error")throw Error(m.message);
     if(m.type==="built")built=m;
     if(m.type==="snapshot"){
      const o=m.state.pairObservation;if(!o)throw Error("No pair observation");
      if(o.runId!==built.pairIdentity.runId||o.elfSHA256!==built.pairIdentity.elfSHA256||o.pauseId!==m.pauseId||o.projectOperation!==1)throw Error("Wrong current pair identity");
      if(phase===0){first=o;phase++;send("select-hart",{hart:1});}
      else if(phase===1){selected=o;phase++;send("step");}
      else if(phase===2){step=o;phase++;send("continue");}
      else if(phase===3){final=o;phase++;send("select-hart",{hart:1});}
      else if(phase===4){peer=o;phase++;send("continue");}
      else throw Error("Unexpected extra snapshot");
     }
     if(m.type==="done"){clearTimeout(timer);w.terminate();resolve({built:{identity:built.pairIdentity,entry:built.entry},first,selected,step,final,peer});}
    }catch(e){fail(e);}};
    w.postMessage({project:{entry:c.entry??"lesson.s",files:c.files,buildOptions:{target:"bare-metal",hartCount:2,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}},source:c.files[0].source,lesson:{id:c.id,kind:"program",language:"asm",memory:"data",target:"bare-metal",hartPairReference:true,...(c.diagnostic?{projectDrafts:{diagnostic:{entry:c.entry}}}:{})},prepared,projectOperation:1,projectMode:"run",debug:true,startAtBreakpoint:false,requiredResult:true,breakpoints:{symbols:["inspect_result"]}});
   });result.push(row);
  }
  return result;
 },cases);
 for(const [i,r] of rows.entries()){
  expect(r.first.selectedHart).toBe(0);expect(r.selected.selectedHart).toBe(1);expect(r.selected.pauseId).toBe(r.first.pauseId);
  expect(r.selected.harts).toEqual(r.first.harts);expect(r.step.harts[0]).toEqual(r.first.harts[0]);expect(r.step.harts[1].pc).not.toBe(r.first.harts[1].pc);
  expect(r.final.selectedHart).toBe(0);expect(BigInt(r.final.counter.value)).toBe(BigInt(cases[i].final));if(cases[i].diagnostic){expect(r.final.diagnostic).toBe(true);expect(r.final.done).toBeNull();expect(BigInt(r.final.handshake.ready)).toBe(1n);expect(BigInt(r.final.handshake.done)).toBe(1n);}
  else expect(r.final.done.value).toBe("0x0000000100000001");
  expect(r.final.harts.map(h=>BigInt(h.hartId))).toEqual([0n,1n]);expect(r.final.peerPolicy).toBe("both-paused");
  expect(r.peer.selectedHart).toBe(1);expect(r.peer.harts).toEqual(r.final.harts);expect(r.peer.counter).toEqual(r.final.counter);
  if(i===0)expect(r.final.events.slice(0,4).map(e=>e.kind)).toEqual(["read","read","store","store"]);
  else if(cases[i].diagnostic){
   const events=r.final.events;expect(events.map(e=>e.kind)).toEqual(["lr","store","sc","read"]);
   expect(events.map(e=>e.hart)).toEqual([0,1,0,0]);
   expect(events[0].reservationActive).toBe(true);expect(BigInt(events[0].returned)).toBe(0n);
   expect(events[1].peerReservationCleared).toBe(true);expect(BigInt(events[1].oldMemory)).toBe(0n);expect(BigInt(events[1].newMemory)).toBe(42n);
   expect(BigInt(events[2].status)).not.toBe(0n);expect(events[2].oldMemory).toBe(events[2].newMemory);expect(BigInt(events[2].newMemory)).toBe(42n);
   expect(BigInt(events[3].returned)).toBe(42n);
  }else if(cases[i].id==="reservation-retry"){
   const events=r.final.events,sc=events.filter(e=>e.kind==="sc"),lr=events.filter(e=>e.kind==="lr");
   expect(sc.filter(e=>BigInt(e.status)===0n)).toHaveLength(2);
   expect(lr).toHaveLength(sc.length);
   for(const e of lr){expect(e.reservationActive).toBe(true);expect(e.reservationAddress).toBe(r.final.counter.address);expect(e.returned).toBe(e.oldMemory);expect(e.oldMemory).toBe(e.newMemory);}
   for(const e of sc){
    if(BigInt(e.status)===0n)expect(BigInt(e.newMemory)).toBe(BigInt(e.oldMemory)+1n);
    else{expect(e.newMemory).toBe(e.oldMemory);expect(e.peerReservationCleared).toBe(false);expect(events.slice(events.indexOf(e)+1).some(x=>x.kind==="lr"&&x.hart===e.hart)).toBe(true);}
   }
   expect(sc.some(e=>BigInt(e.status)!==0n)).toBe(true);
   expect(sc.some(e=>e.peerReservationCleared)).toBe(true);
  }else expect(r.final.events.filter(e=>e.kind==="amoadd").map(e=>BigInt(e.returned))).toEqual(Array.from({length:i===1?2:6},(_,j)=>BigInt((i===1?0:7)+j)));
  console.log("ACTUAL_SHARED_PAIR",JSON.stringify({id:cases[i].id,identity:r.built.identity,initial:r.first.harts.map(h=>h.pc),afterSelectedStep:r.step.harts.map(h=>h.pc),final:r.final.harts.map(h=>h.pc),counter:r.final.counter,done:r.final.done,handshake:r.final.handshake,events:r.final.events}));
 }
});
