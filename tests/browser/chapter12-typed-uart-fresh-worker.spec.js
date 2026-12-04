// Copyright © 2026 Christopher Snow
// Actual current shared-worker normal UART fresh cases only.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const sha=x=>createHash("sha256").update(x).digest("hex");
const read=n=>readFile(new URL("../../content/chapter-12/mmio-poll/"+n,import.meta.url),"utf8");
test("12.4 approved fresh UART B/0/Z/space plus LF, actual polling and output",async({page})=>{
 test.setTimeout(90000);
 const [source,linker]=await Promise.all([read("lesson.s"),read("lab.ld")]);
 const cases=[66,48,90,32].map((byte,i)=>({byte,op:i+1,project:{entry:"lesson.s",files:[{name:"lesson.s",source:source.replace("li a0,65","li a0,"+byte)},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}}}));
 await page.route("**/__uart_fresh_test__",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Normal UART fresh test</title>"}));await page.goto("/__uart_fresh_test__");
 const rows=await page.evaluate(async cases=>{
  const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return new Uint8Array(await r.arrayBuffer());};
  const prepared=Object.fromEntries(await Promise.all(Object.entries({as:"/vendor/binutils/as-new.wasm",ld:"/vendor/binutils/ld-new.wasm",objdump:"/vendor/binutils/objdump.wasm",compiler:"/vendor/compiler/tcc.wasm",runtime:"/vendor/runtime/riscv_emu_rust_wasm_bg.wasm"}).map(async([k,p])=>[k,await get(p)])));
  prepared.cacheKey="uart-fresh-"+crypto.randomUUID();
  const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("");
  const runtimeSHA256=await digest(prepared.runtime);
  const lesson={id:"mmio-poll",kind:"program",language:"asm",target:"bare-metal",memory:"data",typedStorageReference:true};
  const {projectArchive,readProjectArchive}=await import("/course/project-workspace.js");
  const run=async c=>{
   const restored=await readProjectArchive(projectArchive(c.project),c.project);
   const project={...c.project,files:c.project.files.map(f=>({name:f.name,source:restored.files[f.name]})),buildOptions:restored.buildOptions};
   return new Promise((resolve,reject)=>{
    const w=new Worker("/course/worker.js"),timer=setTimeout(()=>finish(Error("bounded normal UART timeout")),20000);
    let built,result,park,serial="",output="";
    function finish(e,v){clearTimeout(timer);w.terminate();e?reject(e):resolve(v);}
    w.onerror=e=>finish(Error(e.message));
    w.onmessage=({data:m})=>{try{
     if(m.type==="error")throw Error(m.message);
     if(m.projectOperation!==c.op)throw Error("wrong current operation");
     if(m.type==="built")built={identity:m.storageIdentity,project:m.project,elf:Array.from(m.elf)};
     if(m.type==="serial")serial+=m.text;if(m.type==="output")output+=m.text;
     if(m.type==="snapshot"){
      const a=m.state.storageObservation;
      if(result||!a||!a.atResult||a.pauseId!==m.pauseId||a.pc!==m.pc||a.runId!==built.identity.runId||a.elfSHA256!==built.identity.elfSHA256||a.projectSHA256!==built.identity.projectSHA256||a.projectOperation!==c.op)throw Error("wrong named result identity");
      if(m.state.memory.bytes.length||m.state.watches.length||m.state.stack.bytes.length)throw Error("unexpected generic memory observations");
      result={observation:a,output,serial};w.postMessage({action:"continue",projectOperation:c.op});
     }
     if(m.type==="park")park=m.storageObservation;
     if(m.type==="done"){if(!result||!park)throw Error("no actual current result/park");finish(null,{runtimeSHA256,built,result,park,output,serial,completion:m.projectOperation});}
    }catch(e){finish(e);}};
    w.postMessage({source:project.files[0].source,project,lesson,projectOperation:c.op,projectMode:"run",prepared,debug:true,startAtBreakpoint:true,requiredResult:true,breakpoints:{symbols:["inspect_result"]}});
   });
  };
  const out=[];for(const c of cases)out.push(await run(c));return out;
 },cases);
 for(const [i,r] of rows.entries()){
  const c=cases[i],id=r.built.identity,a=r.result.observation,p=r.park,scope=r.built.project.storageScope;
  expect(r.runtimeSHA256).toBe("0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc");
  expect(id.elfSHA256).toBe(sha(Uint8Array.from(r.built.elf)));expect(id.projectSHA256).toBe(sha(JSON.stringify(c.project)));
  expect(r.built.project.artifact.files).toEqual(c.project.files.map(f=>({name:f.name,sha256:sha(f.source)})));
  expect(a.kind).toBe("uart");expect(a.truncated).toBe(false);expect(BigInt(a.pc)).toBe(BigInt(scope.result));expect(BigInt(a.sp)).toBe(BigInt(scope.stackTop));
  expect(a.events.filter(e=>e.kind==="write").map(e=>e.byte)).toEqual([c.byte,10]);
  for(const e of a.events){
   expect(BigInt(e.from)).toBe(BigInt(scope[e.kind]));
   if(e.kind==="lsr"){expect(e.address).toBe("0x0000000010000005");expect(e.width).toBe(1);expect(BigInt(e.to)).toBe(BigInt(scope.mask));}
   if(e.kind==="mask"){expect(BigInt(e.result)).toBe(BigInt(e.sample)&32n);expect(BigInt(e.to)).toBe(BigInt(scope.branch));}
   if(e.kind==="branch"){expect(e.taken).toBe(BigInt(e.value)===0n);expect(BigInt(e.to)).toBe(BigInt(e.taken?scope.lsr:scope.write));}
   if(e.kind==="write"){expect(e.address).toBe("0x0000000010000000");expect(e.width).toBe(1);expect(e.executed).toBe(true);expect(BigInt(e.to)).toBe(BigInt(scope.write)+4n);}
  }
  const text=String.fromCharCode(c.byte);
  expect([text,text+"\n"]).toContain(r.result.output);expect(a.observedBytes).toBe(r.result.output.length);
  expect(r.serial).toBe(text+"\n");expect(r.output).toBe(text+"\n");expect(p.observedBytes).toBe(2);expect(p.supported).toBe(true);
  expect(p.runId).toBe(id.runId);expect(p.elfSHA256).toBe(id.elfSHA256);expect(p.projectSHA256).toBe(id.projectSHA256);expect(p.projectOperation).toBe(c.op);
  expect(p.checkpointPauseId).toBe(a.pauseId);expect(p.checkpointPC).toBe(a.pc);expect(BigInt(p.pc)).toBe(BigInt(scope.park));expect(r.completion).toBe(c.op);
  console.log("ACTUAL_TYPED_UART_FRESH",JSON.stringify({byte:c.byte,runtimeSHA256:r.runtimeSHA256,identity:id,files:r.built.project.artifact.files,scope,result:a,serialAtResult:r.result.serial,park:p,serial:r.serial,output:r.output}));
 }
 expect(new Set(rows.map(r=>r.built.identity.runId)).size).toBe(cases.length);
});
