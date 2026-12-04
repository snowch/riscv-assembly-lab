// Copyright © 2026 Christopher Snow
// Ordinary scoped current typed startup, placement and fixed UART A+LF.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const sha=x=>createHash("sha256").update(x).digest("hex");
const read=(id,n)=>readFile(new URL("../../content/chapter-12/"+id+"/"+n,import.meta.url),"utf8");
const profile=(source,linker)=>({entry:"lesson.s",files:[{name:"lesson.s",source},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
const align=(l,d,b)=>{if(d!==null)l=l.replace(".data : { *(.data*) }",".data : { . = ALIGN("+d+"); *(.data*) }");if(b!==null)l=l.replace(".bss (NOLOAD) : { *(.bss*) *(COMMON) }",".bss (NOLOAD) : { . = ALIGN("+b+"); *(.bss*) *(COMMON) }");return l;};
test("ordinary current typed startup allocations, held placement and fixed UART execution",async({page})=>{
 test.setTimeout(180000);
 const a="startup-storage",b="linker-placement",c="mmio-poll";
 const [startup,placement,uart,linker]=await Promise.all([read(a,"lesson.s"),read(b,"lesson.s"),read(c,"lesson.s"),read(a,"lab.ld")]);
 const cases=["0x1122334455667788","0","-1","0x0102030405060708","0x8000000000000000"].map(image=>({id:a,kind:"startup",image,project:profile(startup.replace("0x1122334455667788",image),linker)}));
 for(const marker of ["0x123456789abcdef0","0","-1"])for(const [d,bss] of [[null,null],...[8,32,64,256].flatMap(n=>[[n,null],[null,n],[n,n]])])
  cases.push({id:b,kind:"placement",marker,dataAlignment:d,bssAlignment:bss,project:profile(placement.replace("0x123456789abcdef0",marker),align(linker,d,bss))});
 cases.push({id:c,kind:"uart",project:profile(uart,linker)});
 cases.forEach((v,i)=>v.op=i+1);
 await page.route("**/__typed_storage_test__",r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Typed normal storage test</title>"}));await page.goto("/__typed_storage_test__");
 const rows=await page.evaluate(async cases=>{
  const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return new Uint8Array(await r.arrayBuffer());};
  const prepared=Object.fromEntries(await Promise.all(Object.entries({as:"/vendor/binutils/as-new.wasm",ld:"/vendor/binutils/ld-new.wasm",objdump:"/vendor/binutils/objdump.wasm",compiler:"/vendor/compiler/tcc.wasm",runtime:"/vendor/runtime/riscv_emu_rust_wasm_bg.wasm"}).map(async([k,p])=>[k,await get(p)])));
  prepared.cacheKey="typed-storage-"+crypto.randomUUID();
  const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("");
  const runtimeSHA256=await digest(prepared.runtime);
  const {projectArchive,readProjectArchive}=await import("/course/project-workspace.js");
  const run=async c=>{
   const restored=await readProjectArchive(projectArchive(c.project),c.project);
   const project={...c.project,files:c.project.files.map(f=>({name:f.name,source:restored.files[f.name]})),buildOptions:restored.buildOptions};
   const lesson={id:c.id,kind:"program",language:"asm",target:"bare-metal",memory:"data",typedStorageReference:true};
   return new Promise((resolve,reject)=>{
    const w=new Worker("/course/worker.js"),timer=setTimeout(()=>finish(Error("bounded worker timeout")),20000);
    let built,initial,result,heldInspect,park,output="",serial="";
    function finish(error,value){clearTimeout(timer);w.terminate();error?reject(error):resolve(value);}
    const send=action=>w.postMessage({action,projectOperation:c.op});
    w.onerror=e=>finish(Error(e.message));
    w.onmessage=({data:m})=>{try{
     if(m.type==="error")throw Error(m.message);
     if(m.projectOperation!==c.op)throw Error("wrong current operation");
     if(m.type==="built")built={identity:m.storageIdentity,project:m.project,elf:Array.from(m.elf),entry:m.entry};
     if(m.type==="serial")serial+=m.text;
     if(m.type==="output")output+=m.text;
     if(m.type==="snapshot"){
      const a=m.state.storageObservation;
      if(!a||a.pauseId!==m.pauseId||a.pc!==m.pc||a.runId!==built.identity.runId||a.elfSHA256!==built.identity.elfSHA256||a.projectSHA256!==built.identity.projectSHA256||a.projectOperation!==c.op)throw Error("wrong pause identity");
      if(m.state.memory.bytes.length||m.state.watches.length||m.state.stack.bytes.length)throw Error("unexpected generic memory observations");
      if(!a.atResult){
       if("words" in a||"events" in a||"entry" in a)throw Error("non-result claimed current result fields");
       if(initial||result)throw Error("unexpected extra pause");initial=a;send("continue");return;
      }
      if(result){
       if(c.op!==6||c.kind!=="placement"||a.pauseId!==result.observation.pauseId||a.pc!==result.observation.pc)throw Error("unexpected second result");
       heldInspect=a;finish(null,{runtimeSHA256,built,initial,result,heldInspect,held:true,output,serial});return;
      }
      result={observation:a,registers:m.state.registers,output,serial};
      if(c.kind==="placement"){
       if(c.op===6){send("step");send("continue");send("inspect");}
       else finish(null,{runtimeSHA256,built,initial,result,held:true,output,serial});
       return;
      }
      send("continue");
     }
     if(m.type==="park")park=m;
     if(m.type==="done"){if(!result||!park)throw Error("no actual current result/park");finish(null,{runtimeSHA256,built,initial,result,park,output,serial,completion:m.projectOperation});}
    }catch(e){finish(e);}};
    w.postMessage({source:project.files[0].source,project,lesson,projectOperation:c.op,projectMode:"run",prepared,debug:true,startAtBreakpoint:c.op!==1,requiredResult:true,breakpoints:{symbols:["inspect_result"]}});
   });
  };
  const out=[];for(const c of cases){try{out.push(await run(c));}catch(e){out.push({error:e.message});}}return out;
 },cases);
 const checkWord=(w,b)=>{expect(w.name).toBe(b.name);expect(BigInt(w.address)).toBe(BigInt(b.address));expect(w.section).toBe(b.section);expect(w.bytes).toHaveLength(8);expect(w.bytes.every(v=>Number.isInteger(v)&&v>=0&&v<=255)).toBe(true);expect(BigInt(w.value)).toBe(w.bytes.reduce((n,v,i)=>n|(BigInt(v)<<BigInt(i*8)),0n));};
 for(const [i,r] of rows.entries()){
  const c=cases[i];
  console.log("STORAGE_CASE",c.id,c.image??c.marker??"A+LF",c.dataAlignment??"",c.bssAlignment??"",r.error??"actual completed");
  if(r.error){expect.soft(r.error).toBeUndefined();continue;}
  const id=r.built.identity,a=r.result.observation,scope=r.built.project.storageScope,artifact=r.built.project.artifact;
  expect(r.runtimeSHA256).toBe("0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc");
  expect(r.built.project.hartCount).toBe(1);expect(r.built.entry).toBe(0x80000000);
  expect(id.elfSHA256).toBe(sha(Uint8Array.from(r.built.elf)));expect(id.projectSHA256).toBe(sha(JSON.stringify(c.project)));
  expect(artifact.files).toEqual(c.project.files.map(f=>({name:f.name,sha256:sha(f.source)})));
  expect(a.phase).toBe("pause");expect(a.atResult).toBe(true);expect(a.kind).toBe(c.kind);expect(BigInt(a.pc)).toBe(BigInt(scope.result));expect(BigInt(a.sp)).toBe(BigInt(scope.stackTop));
  if(c.kind!=="uart"){
   expect(BigInt(a.entry.pc)).toBe(BigInt(scope.entry));expect(a.words).toHaveLength(scope.words.length);expect(a.entry.words).toHaveLength(scope.words.length);
   for(const [j,b] of scope.words.entries()){checkWord(a.words[j],b);checkWord(a.entry.words[j],b);}
   const expected=BigInt.asUintN(64,BigInt(c.image??c.marker)),values=a.words.map(w=>BigInt(w.value)),before=a.entry.words.map(w=>BigInt(w.value));
   expect(before[0]).toBe(expected);
   if(c.kind==="startup"){
    expect(values).toEqual([expected,expected,0n]);expect(BigInt(a.s0)).toBe(expected);expect(BigInt(a.s1)).toBe(0n);expect(BigInt(a.s2)).toBe(0n);
   }else{
    expect(values).toEqual([expected,expected]);expect(BigInt(a.t0)).toBe(BigInt(scope.words[0].address));expect(BigInt(a.t1)).toBe(BigInt(scope.words[1].address));expect(BigInt(a.t2)).toBe(expected);expect(BigInt(a.t3)).toBe(expected);
    if(c.dataAlignment)expect(scope.words[0].address%c.dataAlignment).toBe(0);if(c.bssAlignment)expect(scope.words[1].address%c.bssAlignment).toBe(0);
    expect(artifact.elf.sections.some(s=>s.name===".data")).toBe(true);expect(artifact.elf.sections.some(s=>s.name===".bss")).toBe(true);
    expect(artifact.elf.segments.some(s=>s.type===1&&BigInt(s.memsz)>=BigInt(s.filesz))).toBe(true);
    expect(r.held).toBe(true);expect(a.held).toBe(true);
    if(c.op===6)expect(r.heldInspect).toEqual(a);
   }
  }
  if(c.kind!=="placement"){
   const p=r.park.storageObservation;expect(p.phase).toBe("park");expect(p.runId).toBe(id.runId);expect(p.elfSHA256).toBe(id.elfSHA256);expect(p.projectSHA256).toBe(id.projectSHA256);expect(p.projectOperation).toBe(c.op);
   expect(p.checkpointPauseId).toBe(a.pauseId);expect(p.checkpointPC).toBe(a.pc);expect(BigInt(p.pc)).toBe(BigInt(scope.park));expect(r.completion).toBe(c.op);
   if(c.kind==="uart"){
    expect(a.truncated).toBe(false);expect(a.events.filter(e=>e.kind==="write").map(e=>e.byte)).toEqual([65,10]);
    for(const e of a.events){
     expect(BigInt(e.from)).toBe(BigInt(scope[e.kind]));
     if(e.kind==="lsr"){expect(e.address).toBe("0x0000000010000005");expect(e.width).toBe(1);expect(BigInt(e.to)).toBe(BigInt(scope.mask));}
     if(e.kind==="mask"){expect(BigInt(e.result)).toBe(BigInt(e.sample)&32n);expect(BigInt(e.to)).toBe(BigInt(scope.branch));}
     if(e.kind==="branch"){expect(e.taken).toBe(BigInt(e.value)===0n);expect(BigInt(e.to)).toBe(BigInt(e.taken?scope.lsr:scope.write));}
     if(e.kind==="write"){expect(e.address).toBe("0x0000000010000000");expect(e.width).toBe(1);expect(e.executed).toBe(true);expect(BigInt(e.to)).toBe(BigInt(scope.write)+4n);}
    }
    expect(r.serial).toBe("A\n");expect(r.output).toBe("A\n");expect(p.observedBytes).toBe(2);expect(p.supported).toBe(true);
    expect(["A","A\n"]).toContain(r.result.output);expect(a.observedBytes).toBe(r.result.output.length);
   }
  }
  console.log("ACTUAL_TYPED_STORAGE",JSON.stringify({case:{id:c.id,image:c.image,marker:c.marker,dataAlignment:c.dataAlignment,bssAlignment:c.bssAlignment},runtimeSHA256:r.runtimeSHA256,identity:id,files:artifact.files,scope,elf:{entry:artifact.elf.entry,sections:artifact.elf.sections,segments:artifact.elf.segments},initial:r.initial,result:a,held:r.held,park:r.park?.storageObservation,serial:r.serial,output:r.output}));
 }
 expect(new Set(rows.filter(r=>!r.error).map(r=>r.built.identity.runId)).size).toBe(cases.length);
});
