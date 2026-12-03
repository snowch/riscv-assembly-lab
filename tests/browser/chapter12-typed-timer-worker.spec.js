// Copyright © 2026 Christopher Snow
// Technical-only ordinary 12.5 polling, existing shared worker and exact
// visible source/linker. No learner route or wider device/IRQ observation.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const sha=x=>createHash("sha256").update(x).digest("hex");
const read=n=>readFile(new URL("../../content/chapter-12/timer-compare/"+n,import.meta.url),"utf8");
test("ordinary typed timer polling current identity, real checkpoint and disarm",async({page})=>{
 test.setTimeout(90000);
 const source=await read("lesson.s"),linker=await read("lab.ld");
 const project=d=>({entry:"lesson.s",files:[{name:"lesson.s",source:source.replace("DELTA,10000","DELTA,"+d)},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
 const cases=[0,100,10000,100000].map((delta,i)=>({delta,project:project(delta),op:i+1}));
 await page.route("**/__typed_timer_test__",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Typed timer test</title>"}));await page.goto("/__typed_timer_test__");
 const rows=await page.evaluate(async cases=>{
  const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return new Uint8Array(await r.arrayBuffer());};
  const prepared=Object.fromEntries(await Promise.all(Object.entries({as:"/vendor/binutils/as-new.wasm",ld:"/vendor/binutils/ld-new.wasm",objdump:"/vendor/binutils/objdump.wasm",compiler:"/vendor/compiler/tcc.wasm",runtime:"/vendor/runtime/riscv_emu_rust_wasm_bg.wasm"}).map(async([k,p])=>[k,await get(p)])));
  prepared.cacheKey="typed-timer-"+crypto.randomUUID();
  const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("");
  const runtimeSHA256=await digest(prepared.runtime);
  const lesson={id:"timer-compare",kind:"program",language:"asm",target:"bare-metal",memory:"data",typedTimerReference:true};
  const {projectArchive,readProjectArchive}=await import("/course/project-workspace.js");
  const run=async c=>{
   // Rebuild current source archive unchanged for one of the fresh cases.
   const restored=await readProjectArchive(projectArchive(c.project),c.project);
   const project={...c.project,files:c.project.files.map(f=>({name:f.name,source:restored.files[f.name]})),buildOptions:restored.buildOptions};
   return new Promise((resolve,reject)=>{
    const w=new Worker("/course/worker.js"),timer=setTimeout(()=>finish(Error("bounded worker timeout")),20000);
    let built,initial,result,intermediate,park;
    function finish(error,value){clearTimeout(timer);w.terminate();error?reject(error):resolve(value);}
    const send=action=>w.postMessage({action,projectOperation:c.op});
    w.onerror=e=>finish(Error(e.message));
    w.onmessage=({data:m})=>{try{
     if(m.type==="error")throw Error(m.message);
     if(m.projectOperation!==c.op)throw Error("wrong current operation");
     if(m.type==="built")built={identity:m.typedTimerIdentity,project:m.project,elf:Array.from(m.elf),entry:m.entry};
     if(m.type==="snapshot"){
      const a=m.state.timerObservation;
      if(!a||a.pauseId!==m.pauseId||a.pc!==m.pc||a.runId!==built.identity.runId||a.elfSHA256!==built.identity.elfSHA256||a.projectSHA256!==built.identity.projectSHA256||a.projectOperation!==c.op)throw Error("wrong pause identity");
      if(m.state.memory.bytes.length||m.state.watches.length||m.state.stack.bytes.length)throw Error("unexpected generic memory observations");
      if(!a.atResult){
       if("compareReadback" in a||"s0" in a)throw Error("non-result claimed a timer reading");
       if(result){intermediate=a;send("continue");}else{initial=a;send("continue");}
       return;
      }
      if(result)throw Error("duplicate named result");
      result={observation:a,registers:m.state.registers};send(c.delta===100?"step":"continue");
     }
     if(m.type==="park")park=m;
     if(m.type==="done"){if(!result||!park)throw Error("no actual current result/park");finish(null,{runtimeSHA256,built,initial,result,intermediate,park,completion:m.projectOperation});}
    }catch(e){finish(e);}};
    w.postMessage({source:project.files[0].source,project,lesson,projectOperation:c.op,projectMode:"run",prepared,debug:true,startAtBreakpoint:c.delta!==0,requiredResult:true,breakpoints:{symbols:["inspect_result"]}});
   });
  };
  const out=[];for(const c of cases)out.push(await run(c));return out;
 },cases);
 for(const [i,r] of rows.entries()){
  const c=cases[i],id=r.built.identity,a=r.result.observation,p=r.park.timerObservation,scope=r.built.project.timerScope;
  expect(r.runtimeSHA256).toBe("0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc");
  expect(r.built.project.hartCount).toBe(1);expect(r.built.entry).toBe(0x80000000);
  expect(id.elfSHA256).toBe(sha(Uint8Array.from(r.built.elf)));
  expect(id.projectSHA256).toBe(sha(JSON.stringify(c.project)));
  expect(r.built.project.artifact.files).toEqual(c.project.files.map(f=>({name:f.name,sha256:sha(f.source)})));
  expect(a.phase).toBe("pause");expect(a.atResult).toBe(true);expect(a.delta).toBe(c.delta);
  expect(BigInt(a.pc)).toBe(BigInt(scope.result));expect(a.s0).toBe(r.result.registers.s0);expect(a.s1).toBe(r.result.registers.s1);expect(a.s2).toBe(r.result.registers.s2);
  expect(BigInt(a.s1)-BigInt(a.s0)).toBe(BigInt(c.delta));expect(BigInt(a.s2)).toBeGreaterThanOrEqual(BigInt(a.s1));
  expect(a.compareReadback).toEqual({error:0,value:a.s1});
  expect(p.phase).toBe("park");expect(p.runId).toBe(id.runId);expect(p.elfSHA256).toBe(id.elfSHA256);expect(p.projectSHA256).toBe(id.projectSHA256);expect(p.projectOperation).toBe(c.op);
  expect(p.checkpointPauseId).toBe(a.pauseId);expect(p.checkpointPC).toBe(a.pc);expect(BigInt(p.pc)).toBe(BigInt(scope.park));
  expect(p.compareReadback).toEqual({error:0,value:"0xffffffffffffffff"});expect(r.completion).toBe(c.op);
  if(c.delta===0)expect(r.initial.atResult).toBe(false);
  if(c.delta===100)expect(r.intermediate.atResult).toBe(false);
  console.log("ACTUAL_TYPED_TIMER",JSON.stringify({delta:c.delta,runtimeSHA256:r.runtimeSHA256,identity:id,files:r.built.project.artifact.files,scope,initial:r.initial,result:a,intermediate:r.intermediate,park:p,completion:r.completion}));
 }
 expect(new Set(rows.map(r=>r.built.identity.runId)).size).toBe(cases.length);
});
