// Copyright © 2026 Christopher Snow
// Actual selected shared worker. Chapter X is build-only on the current engine;
// the known qualified positive one-hart UART case runs on that same engine.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {readElf} from "../../site/course/elf.js";
const file=(dir,name)=>readFile(new URL("../../content/"+dir+"/"+name,import.meta.url),"utf8");
const sha=x=>createHash("sha256").update(x).digest("hex");
const profile=(files,hartCount)=>({entry:"lesson.s",files,buildOptions:{target:"bare-metal",hartCount,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
const files=dir=>Promise.all(["lesson.s","lab.ld"].map(async name=>({name,source:await file(dir,name)})));
test("typed shared worker builds exact Chapter X artifact without CPU and runs qualified one-hart UART",async({page})=>{
 test.setTimeout(90000);
 const x=profile(await files("chapter-10/atomic-add"),2),boot=profile(await files("chapter-12/boot-print"),1);
 const edited=structuredClone(boot);edited.files[0].source=edited.files[0].source.replace("Hello, UART!","RV64");
 await page.route("**/__typed_project_test__",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Typed project test</title>"}));
 await page.goto("/__typed_project_test__");
 const result=await page.evaluate(async({x,boot,edited})=>{
  const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return new Uint8Array(await r.arrayBuffer());};
  const prepared=Object.fromEntries(await Promise.all(Object.entries({as:"/vendor/binutils/as-new.wasm",ld:"/vendor/binutils/ld-new.wasm",objdump:"/vendor/binutils/objdump.wasm",compiler:"/vendor/compiler/tcc.wasm",runtime:"/vendor/runtime/riscv_emu_rust_wasm_bg.wasm"}).map(async([k,p])=>[k,await get(p)])));
  prepared.script="not the visible linker";prepared.cacheKey="typed-project-"+crypto.randomUUID();
  const {readProjectArchive,projectArchive}=await import("/course/project-workspace.js");
  const imported=await readProjectArchive(projectArchive(x),{...x,buildOptions:{...x.buildOptions,hartCount:1}});
  const replay={entry:x.entry,files:x.files.map(f=>({name:f.name,source:imported.files[f.name]})),buildOptions:imported.buildOptions};
  const xLesson={id:"atomic-add",kind:"program",language:"asm",target:"bare-metal",memory:"data"};
  const bootLesson={id:"boot-print",kind:"program",language:"asm",target:"bare-metal",memory:"stack",baremetalReference:true};
  const makePayload=(p,lesson,op,mode)=>({source:p.files[0].source,project:p,lesson,projectOperation:op,projectMode:mode,prepared,debug:mode==="run",startAtBreakpoint:true,breakpoints:{symbols:["inspect_result"]},requiredResult:mode==="run"});
  function execute(start,onMessage){
   return new Promise((resolve,reject)=>{
    const worker=new Worker("/course/worker.js"),timer=setTimeout(()=>end(Error("worker timeout")),30000);
    function end(error,value){clearTimeout(timer);worker.terminate();error?reject(error):resolve(value);}
    worker.onerror=e=>end(Error(e.message));
    worker.onmessage=({data})=>{try{onMessage(data,worker,value=>end(null,value));}catch(e){end(e);}};
    worker.postMessage(start);
   });
  }
  let assembled,built,phases=[],live=[];
  const build=await execute(makePayload(replay,xLesson,1,"assemble"),(m,w,done)=>{
   if(m.type==="error")throw Error(m.message);
   if(m.type==="phase")phases.push(m.phase);
   if(["snapshot","serial","output","park"].includes(m.type))live.push(m.type);
   if(m.type==="built")built={project:m.project,elf:Array.from(m.elf)};
   if(m.type==="project-ready"){
    if(m.stage==="assembled"){
      if(m.projectOperation!==1)throw Error("wrong assembly identity");assembled=m.assembly;
      w.postMessage({...makePayload(replay,xLesson,2,"link"),action:"project-relink"});
    }else{
      if(m.projectOperation!==2)throw Error("wrong link identity");
      done({assembled,built,phases,live,replay});
    }
   }
  });
  const run=async p=>{
   let built,pause,park,output="",uart;
   return execute(makePayload(p,bootLesson,1,"run"),(m,w,done)=>{
    if(m.type==="error")throw Error(m.message);
    if(m.projectOperation!==1)throw Error("wrong run identity");
    if(m.type==="built")built={project:m.project,elf:Array.from(m.elf),entry:m.entry,symbols:m.symbols};
    if(m.type==="output"){output+=m.text;uart=m.uartObservation;}
    if(m.type==="snapshot"){
      if(pause)throw Error("duplicate checkpoint");
      pause={pc:m.pc,pauseId:m.pauseId};w.postMessage({action:"continue",projectOperation:1});
    }
    if(m.type==="park")park=m;
    if(m.type==="done")done({built,pause,park,output,uart});
   });
  };
  // Only ordinary configuration validation: the selected engine is never
  // started for a two-hart project, and changed hart options invalidate capture.
  const denial=await execute({...makePayload(replay,xLesson,1,"run"),prepared:undefined},(m,w,done)=>{
   if(m.type!=="error")throw Error("Unsupported two-hart request reached tool or runtime phase");
   done(m.message);
  });
  const relinkDenial=await execute(makePayload(replay,xLesson,1,"assemble"),(m,w,done)=>{
   if(m.type==="error")done(m.message);
   else if(m.type==="project-ready"){
    if(m.stage!=="assembled")throw Error("Changed hart count unexpectedly linked");
    const changed={...replay,buildOptions:{...replay.buildOptions,hartCount:1}};
    w.postMessage({...makePayload(changed,xLesson,2,"link"),action:"project-relink"});
   }else if(["snapshot","output","built"].includes(m.type))throw Error("Unrequested observation");
  });
  return {build,denial,relinkDenial,runs:[await run(boot),await run(edited)]};
 },{x,boot,edited});
 expect(result.denial).toContain("Two-hart execution is not qualified");
 expect(result.relinkDenial).toContain("Assemble the current source again");
 expect(result.build.replay).toEqual(x);expect(result.build.live).toEqual([]);expect(result.build.phases).not.toContain("running");
 const built=result.build.built,elf=readElf(Uint8Array.from(built.elf));
 expect(elf.entry).toBe(0x80000000);expect(elf.view.getUint32(48,true)&6).toBe(0);
 expect(built.project.artifact.files.map(f=>f.sha256)).toEqual(x.files.map(f=>sha(f.source)));
 expect(built.project.artifact.buildOptions).toEqual(x.buildOptions);
 expect(built.project.commands[0].args.slice(0,3)).toEqual(["-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax"]);
 expect(built.project.linkerScript).toEqual(x.files[1].source);
 expect(built.project.artifact.elf.flags&6).toBe(0);
 console.log("ACTUAL_TYPED_BUILD",JSON.stringify({sourceHashes:built.project.artifact.files,elf:built.project.artifact.elf.sha256,entry:elf.entry,flags:built.project.artifact.elf.flags,segments:built.project.artifact.elf.segments,options:x.buildOptions,phases:result.build.phases}));
 for(const [i,r] of result.runs.entries()){
  const p=i?edited:boot,expected=i?"RV64\n":"Hello, UART!\n";
  const e=readElf(Uint8Array.from(r.built.elf));expect(r.built.project.artifact.buildOptions).toEqual(p.buildOptions);
  expect(BigInt(r.pause.pc)).toBe(BigInt(e.symbols.get("inspect_result").value));
  expect(BigInt(r.park.arrivalPC)).toBe(BigInt(e.symbols.get("park").value));
  expect(r.output).toBe(expected);expect(r.uart).toEqual({observedBytes:expected.length,supported:true});
  console.log("ACTUAL_TYPED_ONE_HART",JSON.stringify({sourceHashes:r.built.project.artifact.files,elf:r.built.project.artifact.elf.sha256,pause:r.pause,park:r.park,uart:r.uart,output:r.output,options:p.buildOptions}));
 }
});

test("actual selected one-hart reservation normal-success project observes t4, t5 and named RAM",async({page})=>{
 test.setTimeout(90000);
 const dir="chapter-10/reservation-retry",entry="lesson-single-hart.s";
 const starter={...profile(await Promise.all([entry,"lab.ld"].map(async name=>({name,source:await file(dir,name)}))),1),entry};
 const fresh=structuredClone(starter);fresh.files[0].source=fresh.files[0].source.replace("counter: .dword 0","counter: .dword 7");
 await page.route("**/__single_reservation_test__",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Single reservation</title>"}));await page.goto("/__single_reservation_test__");
 const runs=await page.evaluate(async({starter,fresh})=>{
  const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return new Uint8Array(await r.arrayBuffer());};
  const prepared=Object.fromEntries(await Promise.all(Object.entries({as:"/vendor/binutils/as-new.wasm",ld:"/vendor/binutils/ld-new.wasm",objdump:"/vendor/binutils/objdump.wasm",compiler:"/vendor/compiler/tcc.wasm",runtime:"/vendor/runtime/riscv_emu_rust_wasm_bg.wasm"}).map(async([k,p])=>[k,await get(p)])));
  prepared.cacheKey="single-reservation-"+crypto.randomUUID();
  const lesson={id:"reservation-retry",kind:"program",language:"asm",target:"bare-metal",memory:"data",hartPairReference:true,singleReservationReference:true,projectDrafts:{single:{entry:starter.entry}}};
  function execute(project,op){
   return new Promise((resolve,reject)=>{
    const worker=new Worker("/course/worker.js"),timer=setTimeout(()=>end(Error("worker timeout")),30000);
    let built,actual,regs,pc,completion;
    function end(error){clearTimeout(timer);worker.terminate();error?reject(error):resolve({built,actual,regs,pc,completion});}
    worker.onerror=e=>end(Error(e.message));
    worker.onmessage=({data:m})=>{try{
      if(m.projectOperation!==op)throw Error("wrong project operation");
      if(m.type==="error")throw Error(m.message);
      if(m.type==="built")built={identity:m.singleReservationIdentity,project:m.project,elf:Array.from(m.elf)};
      if(m.type==="snapshot"){if(actual)throw Error("duplicate result");actual=m.state.singleReservation;regs=m.state.registers;pc=m.pc;worker.postMessage({action:"continue",projectOperation:op});}
      if(m.type==="done"){completion=m.projectOperation;end();}
    }catch(e){end(e);}};
    worker.postMessage({source:project.files[0].source,project,lesson,projectOperation:op,projectMode:"run",prepared,debug:true,startAtBreakpoint:true,breakpoints:{symbols:["inspect_result"]},requiredResult:true});
   });
  }
  return [await execute(starter,1),await execute(fresh,2)];
 },{starter,fresh});
 for(const [i,r] of runs.entries()){
  const expected=i?8:1,p=i?fresh:starter,a=r.actual,id=r.built.identity;
  expect(r.built.project.hartCount).toBe(1);expect(a.atResult).toBe(true);expect(a.pc).toBe(r.pc);
  expect(a.runId).toBe(id.runId);expect(a.projectOperation).toBe(i+1);expect(a.pauseId).toBe(1);
  expect(id.elfSHA256).toBe(sha(Uint8Array.from(r.built.elf)));expect(a.elfSHA256).toBe(id.elfSHA256);
  expect(a.projectSHA256).toBe(id.projectSHA256);expect(r.built.project.artifact.files).toEqual(p.files.map(f=>({name:f.name,sha256:sha(f.source)})));
  expect(BigInt(r.regs.t4)).toBe(0n);expect(BigInt(r.regs.t5)).toBe(BigInt(expected));expect(BigInt(a.counter.value)).toBe(BigInt(expected));expect(a.counter.bytes).toEqual([expected,0,0,0,0,0,0,0]);
  expect(BigInt(a.counter.address)).toBe(BigInt(r.built.project.singleCounter.address));expect(r.completion).toBe(i+1);
 }
 expect(runs[0].built.identity.runId).not.toBe(runs[1].built.identity.runId);
});
