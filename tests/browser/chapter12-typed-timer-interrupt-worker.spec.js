// Copyright © 2026 Christopher Snow
// Ordinary positive timer handler/return and counter, current typed worker.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const sha=x=>createHash("sha256").update(x).digest("hex");
const read=(id,n)=>readFile(new URL("../../content/chapter-12/"+id+"/"+n,import.meta.url),"utf8");
const profile=(source,linker)=>({entry:"lesson.s",files:[{name:"lesson.s",source},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
test("ordinary typed timer interrupt current identity, actual normal handler returns and counter output",async({page})=>{
 test.setTimeout(180000);
 const trap="trap-save-restore",counter="uart-timer-counter";
 const [t,c,l]=await Promise.all([read(trap,"lesson.s"),read(counter,"lesson.s"),read(trap,"lab.ld")]);
 const cases=[];
 for(const delta of [1000,10000,100000]){
  for(const [a,b] of [["0x1234","0x5678"],["7","9"],["-1","0"]])
   cases.push({id:trap,kind:"trap",delta,pair:[a,b],project:profile(t.replace("DELTA,10000","DELTA,"+delta).replace("li t0,0x1234","li t0,"+a).replace("li t1,0x5678","li t1,"+b),l)});
  for(const count of [0,1,3,5,9])cases.push({id:counter,kind:"counter",delta,count,project:profile(c.replace("DELTA,10000","DELTA,"+delta).replace("COUNT,3","COUNT,"+count),l)});
 }
 cases.forEach((v,i)=>v.op=i+1);
 await page.route("**/__typed_timer_interrupt_test__",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Typed normal timer test</title>"}));await page.goto("/__typed_timer_interrupt_test__");
 const rows=await page.evaluate(async cases=>{
  const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return new Uint8Array(await r.arrayBuffer());};
  const prepared=Object.fromEntries(await Promise.all(Object.entries({as:"/vendor/binutils/as-new.wasm",ld:"/vendor/binutils/ld-new.wasm",objdump:"/vendor/binutils/objdump.wasm",compiler:"/vendor/compiler/tcc.wasm",runtime:"/vendor/runtime/riscv_emu_rust_wasm_bg.wasm"}).map(async([k,p])=>[k,await get(p)])));
  prepared.cacheKey="typed-irq-"+crypto.randomUUID();
  const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("");
  const runtimeSHA256=await digest(prepared.runtime);
  const {projectArchive,readProjectArchive}=await import("/course/project-workspace.js");
  const run=async c=>{
   const restored=await readProjectArchive(projectArchive(c.project),c.project);
   const project={...c.project,files:c.project.files.map(f=>({name:f.name,source:restored.files[f.name]})),buildOptions:restored.buildOptions};
   const lesson={id:c.id,kind:"program",language:"asm",target:"bare-metal",memory:"stack",typedTimerInterruptReference:true};
   return new Promise((resolve,reject)=>{
    const w=new Worker("/course/worker.js"),timer=setTimeout(()=>finish(Error("bounded worker timeout")),25000);
    let built,initial,result,park,output="",serial="";
    function finish(error,value){clearTimeout(timer);w.terminate();error?reject(error):resolve(value);}
    const send=action=>w.postMessage({action,projectOperation:c.op});
    w.onerror=e=>finish(Error(e.message));
    w.onmessage=({data:m})=>{try{
     if(m.type==="error")throw Error(m.message);
     if(m.projectOperation!==c.op)throw Error("wrong current operation");
     if(m.type==="built")built={identity:m.timerInterruptIdentity,project:m.project,elf:Array.from(m.elf),entry:m.entry};
     if(m.type==="serial")serial+=m.text;
     if(m.type==="output")output+=m.text;
     if(m.type==="snapshot"){
      const a=m.state.timerInterruptObservation;
      if(!a||a.pauseId!==m.pauseId||a.pc!==m.pc||a.runId!==built.identity.runId||a.elfSHA256!==built.identity.elfSHA256||a.projectSHA256!==built.identity.projectSHA256||a.projectOperation!==c.op)throw Error("wrong pause identity");
      if(m.state.memory.bytes.length||m.state.watches.length||m.state.stack.bytes.length)throw Error("unexpected generic memory observations");
      if(!a.atResult){
       if("handlerEntries" in a||"compareReadback" in a||"s0" in a)throw Error("non-result claimed current result fields");
       if(initial||result)throw Error("unexpected extra pause");initial=a;send("continue");return;
      }
      if(result)throw Error("duplicate named result");
      result={observation:a,registers:m.state.registers,output,serial};send("continue");
     }
     if(m.type==="park")park=m;
     if(m.type==="done"){if(!result||!park)throw Error("no actual current result/park");finish(null,{runtimeSHA256,built,initial,result,park,output,serial,completion:m.projectOperation});}
    }catch(e){finish(e);}};
    w.postMessage({source:project.files[0].source,project,lesson,projectOperation:c.op,projectMode:"run",prepared,debug:true,startAtBreakpoint:c.op!==1,requiredResult:true,breakpoints:{symbols:["inspect_result"]}});
   });
  };
  const out=[];
  for(const c of cases){try{out.push(await run(c));}catch(e){out.push({error:e.message});}}
  return out;
 },cases);
 for(const [i,r] of rows.entries()){
  const c=cases[i];
  console.log("TIMER_CASE",c.id,c.delta,c.pair??c.count,r.error??"actual completed");
  if(r.error){expect.soft(r.error).toBeUndefined();continue;}
  const id=r.built.identity,a=r.result.observation,p=r.park.timerInterruptObservation,scope=r.built.project.timerInterruptScope;
  expect(r.runtimeSHA256).toBe("0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc");
  expect(r.built.project.hartCount).toBe(1);expect(r.built.entry).toBe(0x80000000);
  expect(id.elfSHA256).toBe(sha(Uint8Array.from(r.built.elf)));expect(id.projectSHA256).toBe(sha(JSON.stringify(c.project)));
  expect(r.built.project.artifact.files).toEqual(c.project.files.map(f=>({name:f.name,sha256:sha(f.source)})));
  expect(a.phase).toBe("pause");expect(a.atResult).toBe(true);expect(a.delta).toBe(c.delta);expect(a.kind).toBe(c.kind);
  expect(BigInt(a.pc)).toBe(BigInt(scope.result));expect(a.s0).toBe(r.result.registers.s0);expect(a.s1).toBe(r.result.registers.s1);expect(a.s2).toBe(r.result.registers.s2);
  expect(BigInt(a.sp)).toBe(BigInt(scope.stackTop));
  expect(p.phase).toBe("park");expect(p.runId).toBe(id.runId);expect(p.elfSHA256).toBe(id.elfSHA256);expect(p.projectSHA256).toBe(id.projectSHA256);expect(p.projectOperation).toBe(c.op);
  expect(p.checkpointPauseId).toBe(a.pauseId);expect(p.checkpointPC).toBe(a.pc);expect(BigInt(p.pc)).toBe(BigInt(scope.park));expect(r.completion).toBe(c.op);
  if(c.kind==="trap"){
   const v=a.trap;expect(a.handlerEntries).toBe(1);expect(BigInt(a.s0)).toBe(1n);
   expect(BigInt(v.handlerPC)).toBe(BigInt(scope.handler));expect(BigInt(v.saved.pc)).toBe(BigInt(scope.saved));expect(BigInt(v.beforeReturn.pc)).toBe(BigInt(scope.mret));
   expect(v.beforeReturn.cause).toBe(a.s1);expect(BigInt(a.s1)).toBe(0x8000000000000007n);expect(v.beforeReturn.mepc).toBe(a.s2);expect(v.resumed.pc).toBe(a.s2);
   expect(BigInt(v.incoming.t0)).toBe(BigInt.asUintN(64,BigInt(c.pair[0])));expect(BigInt(v.incoming.t1)).toBe(BigInt.asUintN(64,BigInt(c.pair[1])));
   expect(BigInt(v.incoming.t2)).toBe(8n);expect(BigInt(v.incoming.sp)).toBe(BigInt(scope.stackTop));expect(BigInt(v.saved.sp)).toBe(BigInt(scope.stackTop)-32n);
   expect(v.saved.words).toEqual(["t0","t1","t2","t3"].map(k=>({error:0,value:v.incoming[k]})));
   expect(v.beforeReturn.registers).toEqual(v.incoming);expect(v.resumed.registers).toEqual(v.incoming);
   for(const k of ["t0","t1","t2","t3","sp"])expect(r.result.registers[k]).toBe(v.incoming[k]);
   expect(a.compareReadback).toEqual({error:0,value:"0xffffffffffffffff"});expect(p.compareReadback).toEqual(a.compareReadback);expect(r.serial).toBe("");
  }else{
   expect(a.handlerEntries).toBe(c.count);expect(p.handlerEntries).toBe(c.count);
   expect(a.entries.map(e=>BigInt(e.s0))).toEqual(Array.from({length:c.count},(_,j)=>BigInt(j)));
   expect(a.entries.every(e=>BigInt(e.pc)===BigInt(scope.handler))).toBe(true);
   for(const k of ["s0","s1","s2"])expect(BigInt(a[k])).toBe(BigInt(c.count));
   const expected=Array.from({length:c.count},(_,j)=>j+1+"\n").join("");
   expect(r.output).toBe(expected);expect(r.serial).toBe(expected);expect(p.observedBytes).toBe(expected.length);expect(p.supported).toBe(true);
   expect([expected,expected.slice(0,-1)]).toContain(r.result.output);
   expect(a.observedBytes).toBe(r.result.output.length);expect(p.boundedParkHandlerObserved).toBe(false);
   expect(p.postDisarmHandlerObserved).toBe(c.count===0?undefined:false);
   expect(a.compareReadback).toEqual(c.count===0?null:{error:0,value:"0xffffffffffffffff"});expect(p.compareReadback).toEqual(a.compareReadback);
  }
  console.log("ACTUAL_TYPED_TIMER_INTERRUPT",JSON.stringify({case:{id:c.id,delta:c.delta,pair:c.pair,count:c.count},runtimeSHA256:r.runtimeSHA256,identity:id,files:r.built.project.artifact.files,scope,initial:r.initial,result:a,park:p,serial:r.serial,output:r.output}));
 }
 expect(new Set(rows.filter(r=>!r.error).map(r=>r.built.identity.runId)).size).toBe(cases.length);
});
