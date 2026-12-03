// Technical-only current source/cumulative runtime positive qualification.
// No canonical asset, project workspace or learner route changes.
import assert from "node:assert/strict";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {chromium} from "@playwright/test";

const [main,authored,candidate,artifactDir]=process.argv.slice(2).map(p=>resolve(p));
assert.ok(main&&authored&&candidate&&artifactDir,"Provide exact main, authored X, cumulative candidate web and output directory");
const mainHead="dc9ec80ba99a2899e52d07faa987cc7ee5fc3651";
const authoredHead="495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4";
const head=dir=>execFileSync("git",["-C",dir,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
assert.equal(head(main),mainHead);assert.equal(head(authored),authoredHead);
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const imp=path=>import(pathToFileURL(join(main,path)).href);
const selectedPath=join(main,"site/vendor/runtime");
const selectedHash="01759512e75181040300b1980d32f9cdac7f65d59a3da24bb550a128cb219ec1";
const candidateHash="0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc";
const runtimes={};
for(const [name,path,hash] of [["selected",selectedPath,selectedHash],["cumulative",candidate,candidateHash]]){
  const js=await readFile(join(path,"riscv_emu_rust_wasm.js"));
  const wasm=await readFile(join(path,"riscv_emu_rust_wasm_bg.wasm"));
  assert.equal(sha(wasm),hash);
  const glue=await import(pathToFileURL(join(path,"riscv_emu_rust_wasm.js")).href);
  await glue.default({module_or_path:wasm});
  runtimes[name]={js,wasm,glue,jsSHA256:sha(js),wasmSHA256:sha(wasm),
    exports:WebAssembly.Module.exports(new WebAssembly.Module(wasm)).map(e=>e.name)};
}
assert.ok(runtimes.selected.exports.every(e=>runtimes.cumulative.exports.includes(e)),"all selected runtime exports retained");
assert.ok(runtimes.cumulative.exports.some(e=>e.startsWith("chapterxhartpair")));
const {tool}=await imp("tools/node-toolchain.js");
const {buildLesson}=await imp("site/course/builder.js");
const {buildProject}=await imp("site/course/project-builder.js");
const {readElf}=await imp("site/course/elf.js");
const {replaceGuestFile}=await imp("site/filesystem.js");
const {createXv6}=await imp("site/xv6-checkpoint.mjs");
const load=path=>readFile(join(main,"site",path));
const assets=Object.fromEntries(await Promise.all([["as","vendor/binutils/as-new.wasm"],["ld","vendor/binutils/ld-new.wasm"],["objdump","vendor/binutils/objdump.wasm"],["compiler","vendor/compiler/tcc.wasm"]].map(async ([name,path])=>[name,await load(path)])));
assets.script=(await load("course/user.ld")).toString();
const factories=Object.fromEntries(await Promise.all(["as","ld","objdump"].map(async name=>[name,await tool(name)])));
const source=(folder,file="lesson.s")=>readFile(join(authored,"content/chapter-10",folder,file),"utf8");
const fixture=(folder,file)=>readFile(join(main,"tests/fixtures",folder,file),"utf8");
const out=[];
function evidence(id,b,sources,linker){
  const parsed=readElf(b.elf), symbols=Object.fromEntries([...parsed.symbols.values()].filter(s=>s.name).map(s=>[s.name,s.value]));
  return {id,sourceSHA256:sha(sources[0]),fileSHA256:sources.map(sha),linkerSHA256:sha(linker),elfSHA256:sha(b.elf),
    commands:b.buildOptions??b.project?.commands,entry:parsed.entry,symbols,
    instructions:b.disassembly?.map(i=>({address:i.address,text:i.text}))??[],elf:Array.from(b.elf)};
}
async function bare(id,s,linker){
  const b=await buildLesson(s,{id,kind:"program",language:"asm",target:"bare-metal",numberReadings:"unsigned"},{},
    {...assets,target:"bare-metal",script:linker},factories,"bare-metal");
  assert.equal(b.program,s);
  assert.deepEqual(b.buildOptions.assemblerArgs.slice(0,3),["-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax"]);
  assert.ok(b.buildOptions.linkerArgs.includes("--no-relax")&&b.buildOptions.linkerArgs.includes("lab.ld"));
  return evidence(id,b,[s],linker);
}
const cases=[];
for(const [id,folder,expected,count,initial] of [
  ["amo-base","atomic-add",2,1,0],["amo-edit","atomic-add",13,3,7],
  ["lost-update","two-harts-shared-word",1,1,0],["lr-sc","reservation-retry",2,1,0],
  ["lock","lock-acquire-release",2,1,0],["amo-cancel","atomic-add",2000,1000,0],
]){
  const s=(await source(folder)).replace(".equ COUNT,1",".equ COUNT,"+count).replace("counter: .dword 0","counter: .dword "+initial);
  const b=await bare(id,s,await source(folder,"lab.ld"));
  cases.push({...b,expected,count,initial});
}
const single=await bare("single-hart-lr-sc",await source("reservation-retry","lesson-single-hart.s"),await source("reservation-retry","lab.ld"));
const timer=await bare("timer-counter",await fixture("runtime-baremetal-qualification/uart-timer-counter","lesson.s"),await fixture("runtime-baremetal-qualification/uart-timer-counter","lab.ld"));
const fpS=await fixture("runtime-fp-lesson-ops","arithmetic.s");
const fp=await buildLesson(fpS,{id:"fp-positive",kind:"program",language:"asm"},{},assets,factories);
const fpCase=evidence("fp-positive",fp,[fpS],assets.script);
const caller=await fixture("runtime-hard-float","caller.s"),bridge=await fixture("runtime-hard-float","bridge.c");
const mixed=await buildProject({entry:"caller.s",files:[{name:"caller.s",source:caller},{name:"bridge.c",source:bridge}]},assets,factories);
const mixedCase=evidence("mixed-hard-float",mixed,[caller,bridge],assets.script);
const [kernel,disk,selectedCheckpointBytes]=await Promise.all([load("images/kernel"),load("images/fs.img"),load("images/boot-checkpoint.bin")]);
const selectedMetadata=JSON.parse((await load("images/boot-checkpoint.json")).toString());
async function generateCheckpoint(runtime){
  const vm=runtime.glue.WasmRiscv.new();
  try{
    vm.setup_program(kernel);vm.setup_filesystem(disk);
    const missing=new Uint8Array(1),pc=vm.get_address_of_symbol("fsinit",missing);
    assert.equal(missing[0],0);
    let reached=false;
    for(let i=0;i<100&&!reached;i++)reached=vm.run_until_breakpoints(new BigUint64Array([pc]),1000000);
    assert.ok(reached&&vm.read_pc()===pc);
    while(vm.get_output()!==0){}
    const bytes=vm.boot_checkpoint();
    return {bytes,metadata:{schema:1,point:"fsinit",pc:"0x"+pc.toString(16),runtime:runtime.wasmSHA256,
      kernel:sha(kernel),disk:sha(disk),checkpoint:sha(bytes),bytes:bytes.length}};
  }finally{vm.free();}
}
const selectedCheckpoint={bytes:selectedCheckpointBytes,metadata:selectedMetadata};
const candidateCheckpoint=await generateCheckpoint(runtimes.cumulative);
assert.equal(candidateCheckpoint.metadata.pc,selectedMetadata.pc);
assert.equal(candidateCheckpoint.metadata.kernel,selectedMetadata.kernel);assert.equal(candidateCheckpoint.metadata.disk,selectedMetadata.disk);
await mkdir(artifactDir,{recursive:true});
await writeFile(join(artifactDir,"boot-checkpoint.bin"),candidateCheckpoint.bytes);
await writeFile(join(artifactDir,"boot-checkpoint.json"),JSON.stringify(candidateCheckpoint.metadata,null,2)+"\n");
function runBare(runtime,b,kind){
  const vm=runtime.glue.WasmRiscv.new();
  try{
    vm.setup_program(new Uint8Array(b.elf));
    const pc=BigInt(b.symbols.inspect_result);
    assert.ok(vm.run_until_breakpoints(new BigUint64Array([pc]),1000000)&&vm.read_pc()===pc);
    if(kind==="lr"){
      const err=new Uint8Array(1),word=vm.load_doubleword(BigInt(b.symbols.counter),err);
      assert.equal(err[0],0);assert.equal(word,1n);assert.equal(vm.read_register(29),0n);
      return {pc:String(pc),word:String(word),scStatus:String(vm.read_register(29))};
    }
    let uart="";for(let byte;(byte=vm.get_output())!==0;)uart+=String.fromCharCode(byte);
    assert.equal(vm.read_register(8),3n);assert.equal(vm.read_register(9),3n);
    // At inspect_result the final newline can remain pending in the UART.
    assert.match(uart.replaceAll("\r",""),/^1\n2\n3\n?$/);
    return {pc:String(pc),interrupts:String(vm.read_register(8)),consumed:String(vm.read_register(9)),uart};
  }finally{vm.free();}
}
for(const [b,kind] of [[single,"lr"],[timer,"timer"]]){
  const selected=runBare(runtimes.selected,b,kind),cumulative=runBare(runtimes.cumulative,b,kind);
  assert.deepEqual(cumulative,selected);out.push({id:b.id,selected,cumulative});
}
function drain(vm){let s="";for(let c;(c=vm.get_output())!==0;)s+=String.fromCharCode(c);return s;}
async function guest(runtime,b,checkpoint,symbol,restored){
  const {vm,restored:actual}=await createXv6(runtime.glue,{kernel,disk,runtimeBytes:runtime.wasm,checkpoint,
    runDisk:replaceGuestFile(disk,"workbench",new Uint8Array(b.elf))});
  try{
    assert.equal(actual,restored);
    let prompt="";
    for(let n=0;n<1200&&!prompt.endsWith("$ ");n++){vm.run_cycles(100000);prompt+=drain(vm);}
    assert.ok(prompt.endsWith("$ "));
    for(const byte of new TextEncoder().encode("workbench\n"))vm.put_input(byte);
    const pc=BigInt(b.symbols[symbol]);
    let reached=false;
    for(let n=0;n<1200&&!reached;n++)reached=vm.run_until_breakpoints(new BigUint64Array([pc]),100000);
    assert.ok(reached&&vm.read_pc()===pc);
    const raw=Array.from(vm.read_user_fp_state(),String);
    assert.equal(raw.length,35);
    return {pc:String(pc),fcsr:raw[1],fpr:raw.slice(3),regs:[8,9,18,19,20,21,22].map(i=>String(vm.read_register(i)))};
  }finally{vm.free();}
}
for(const [b,symbol] of [[fpCase,"inspect_result"],[mixedCase,"after_c"]]){
  for(const mode of ["cold","restored"]){
    const restored=mode==="restored";
    const selected=await guest(runtimes.selected,b,restored?selectedCheckpoint:null,symbol,restored);
    const cumulative=await guest(runtimes.cumulative,b,restored?candidateCheckpoint:null,symbol,restored);
    assert.deepEqual(cumulative,selected);
    if(b.id==="fp-positive"){
      assert.equal(BigInt(cumulative.fpr[2]),0xffffffff3f800000n);
      assert.equal(BigInt(cumulative.fpr[3]),0xffffffff3f800001n);
      assert.equal(BigInt(cumulative.fcsr)&31n,1n);
    }else assert.equal(BigInt(cumulative.fpr[10]),0x401c000000000000n);
    out.push({id:b.id,mode,selected,cumulative});
  }
}

// Pin current-built project bytes, then use the existing isolated technical
// worker. The lifecycle harness is not the canonical offline/controller path.
const long=cases.find(b=>b.id==="amo-cancel"),normal=cases.find(b=>b.id==="amo-edit");
const project=b=>JSON.stringify({elf:b.elf,symbols:b.symbols,sourceSHA256:b.sourceSHA256,elfSHA256:b.elfSHA256});
const files=new Map([
  ["/shell.html",Buffer.from("<!doctype html><title>Positive cumulative technical runtime</title>")],
  ["/technical-worker.mjs",await readFile(new URL("technical-worker.mjs",import.meta.url))],
  ["/riscv_emu_rust_wasm.js",runtimes.cumulative.js],["/riscv_emu_rust_wasm_bg.wasm",runtimes.cumulative.wasm],
  ["/normal.json",Buffer.from(project(normal))],["/long.json",Buffer.from(project(long))]
]);
const manifest=[...files].map(([path,bytes])=>({path,bytes:bytes.length,sha256:sha(bytes)}));
files.set("/manifest.json",Buffer.from(JSON.stringify(manifest)));
const sw=`const NAME="chapter-x-cumulative-positive";const files=${JSON.stringify([...files.keys()])};self.addEventListener("install",e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));self.addEventListener("fetch",e=>{if(e.request.method==="GET"&&new URL(e.request.url).origin===self.location.origin)e.respondWith(caches.open(NAME).then(c=>c.match(e.request)).then(r=>r||new Response("Not cached",{status:404})));});`;
files.set("/positive-offline-sw.js",Buffer.from(sw));
let requests=0;
const server=createServer((req,res)=>{
  requests++;
  const bytes=files.get(req.url);
  if(!bytes){res.statusCode=404;return res.end();}
  res.setHeader("Content-Type",req.url.endsWith(".wasm")?"application/wasm":req.url.endsWith(".js")||req.url.endsWith(".mjs")?"text/javascript":req.url.endsWith(".json")?"application/json":"text/html");
  res.end(bytes);
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const browser=await chromium.launch({args:["--no-sandbox"],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
  const context=await browser.newContext(),page=await context.newPage();
  const base="http://127.0.0.1:"+server.address().port;
  await page.goto(base+"/shell.html");
  const pairRows=await page.evaluate(async cases=>{
    const must=(v,label)=>{if(!v)throw Error(label);};
    const runtime=await import("/riscv_emu_rust_wasm.js");await runtime.default();
    const rows=[];
    for(const b of cases){
      const m=runtime.ChapterXHartPair.load(new Uint8Array(b.elf));
      try{
        const counter=()=>m.read_ram(BigInt(b.symbols.counter));
        const word=label=>m.read_ram(BigInt(b.symbols[label]));
        must(counter()===BigInt(b.initial),"actual initial counter");
        const initialHarts=[0,1].map(hart=>({pc:String(m.snapshot(hart)[0]),hartId:String(m.snapshot(hart)[1])}));
        must(initialHarts.every((h,i)=>h.pc===String(b.entry)&&h.hartId===String(i)),"actual distinct hart IDs and linked initial PCs");
        let steps=0,success=0,owner=null;const oldValues=[],events=[];
        const instruction=new Map(b.instructions.map(i=>[BigInt(i.address),i.text]));
        while(m.snapshot(0)[0]!==BigInt(b.symbols.inspect_result)&&steps<5000){
          const hart=steps%2,here=m.snapshot(hart)[0],op=instruction.get(here)??"",peer=Array.from(m.snapshot(1-hart),String),prior=counter();
          const before=m.snapshot(hart);
          must(m.step(hart),"valid selected step");
          const after=m.snapshot(hart),next=counter();
          must(after[1]===BigInt(hart),"actual selected hart ID");
          // Peer PC, integer state and ordinary CSR observations are stable;
          // legal competing reservations may be invalidated by a peer store.
          const peerAfter=Array.from(m.snapshot(1-hart),String);
          must(peerAfter.every((v,i)=>i===4||i===5||v===peer[i]),"peer snapshot preserved");
          if(/amoadd\.d\.aqrl/.test(op)){
            must(after[6+7]===prior&&next===prior+1n,"AMO returned-old and increment");
            oldValues.push(String(prior));
          }else if(/sc\.d\.rl/.test(op)){
            const status=after[6+29];
            if(status===0n){must(next===prior+1n,"successful normal SC");success++;}
            else must(next===prior,"ordinary contended SC no write");
            events.push({hart,op:"sc",status:String(status)});
          }else if(/amoswap\.w\.aq/.test(op)){
            if(after[6+28]===0n){must(owner===null,"nonoverlapping lock ownership");owner=hart;}
          }else if(/amoswap\.w\.rl/.test(op)){
            must(owner===hart,"actual owner release");owner=null;
          }else if(b.id==="lost-update"&&(/\bld\s+t2,0\(s1\)/.test(op)||/\bsd\s+t2,0\(s1\)/.test(op))){
            events.push({hart,op:op.includes("ld")?"load":"store",before:String(prior),after:String(next)});
          }
          steps++;
        }
        must(m.snapshot(0)[0]===BigInt(b.symbols.inspect_result),"linked actual result");
        must(counter()===BigInt(b.expected),"expected numerical result");
        must(word("done")===0x100000001n,"both actual completions");
        if(b.id.startsWith("amo"))must(oldValues.length===2*b.count&&new Set(oldValues).size===oldValues.length,"ordinary AMO sequence");
        if(b.id==="lr-sc")must(success===2*b.count,"ordinary successful reservations");
        if(b.id==="lock")must(owner===null&&(word("lock")&0xffffffffn)===0n,"lock released");
        if(b.id==="lost-update")must(events.slice(0,4).map(e=>e.op).join(",")==="load,load,store,store","actual both loads before stores");
        rows.push({id:b.id,steps,pc:String(m.snapshot(0)[0]),final:String(counter()),done:String(word("done")),
          initialHarts,finalHarts:[0,1].map(hart=>({pc:String(m.snapshot(hart)[0]),hartId:String(m.snapshot(hart)[1])})),oldValues,success,events});
      }finally{m.free();}
    }
    return rows;
  },cases.filter(b=>b.id!=="amo-cancel"));
  await page.evaluate(async()=>{
    await navigator.serviceWorker.register("/positive-offline-sw.js");await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller)await new Promise(ok=>navigator.serviceWorker.addEventListener("controllerchange",ok,{once:true}));
  });
  const cached=await page.evaluate(async manifest=>{
    const cache=await caches.open("chapter-x-cumulative-positive");
    for(const row of manifest){
      const bytes=await (await cache.match(row.path)).arrayBuffer();
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
      if(bytes.byteLength!==row.bytes||digest!==row.sha256)throw Error("Cached identity mismatch");
    }
    return manifest.length;
  },manifest);
  const beforeOffline=requests;
  await context.setOffline(true);
  await page.goto(base+"/shell.html");
  const lifecycle=await page.evaluate(async()=>{
    const must=(v,label)=>{if(!v)throw Error(label);};
    const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
    function worker(){
      const w=new Worker("/technical-worker.mjs",{type:"module"}),messages=[];
      w.onmessage=e=>messages.push(e.data);w.onerror=e=>messages.push({type:"error",error:e.message});
      const send=(command,id,options={})=>w.postMessage({command,id,...options});
      async function wait(id,type){
        for(let i=0;i<400;i++){
          const failure=messages.find(m=>m.type==="error");if(failure)throw Error(failure.error);
          const match=messages.find(m=>m.id===id&&m.type===type);if(match)return match;
          await sleep(10);
        }
        throw Error("Timed out: "+id+" "+type);
      }
      return {w,messages,send,wait};
    }
    const h=worker();
    try{
      h.send("load",1,{path:"/long.json"});const first=await h.wait(1,"ready");
      must(first.observation.counter==="0"&&first.observation.steps===0,"fresh long project");
      h.send("step",2,{hart:0});const step=await h.wait(2,"step");
      must(step.observation.steps===1&&JSON.stringify(step.observation.harts[1])===JSON.stringify(first.observation.harts[1]),"actual selected step");
      h.send("run",3,{budget:100000,order:[0,1]});await h.wait(3,"progress");
      h.send("cancel",4);const cancelled=await h.wait(4,"cancelled"),count=h.messages.length;
      await sleep(50);must(h.messages.length===count,"cancel stopped active work");
      h.send("reset",5);const reset=await h.wait(5,"ready");
      must(reset.observation.counter==="0"&&reset.observation.steps===0,"fresh reset");
      h.send("load",6,{path:"/normal.json"});const loaded=await h.wait(6,"ready");
      must(loaded.observation.counter==="7"&&loaded.observation.steps===0,"ordinary edited current-built project loaded");
      h.send("run",7,{budget:5000,order:[0,1]});const result=await h.wait(7,"terminal");
      must(result.state==="linked-result"&&result.observation.counter==="13","fresh offline linked result");
      const replace=worker();
      try{
        replace.send("load",8,{path:"/long.json"});await replace.wait(8,"ready");
        replace.send("run",9,{budget:100000,order:[0,1]});await replace.wait(9,"progress");
        replace.w.terminate();const stopped=replace.messages.length;await sleep(50);
        must(replace.messages.length===stopped,"active terminated worker stopped");
      }finally{replace.w.terminate();}
      const fresh=worker();
      try{
        fresh.send("load",10,{path:"/normal.json"});const ready=await fresh.wait(10,"ready");
        must(ready.observation.steps===0&&ready.observation.counter==="7","replacement fresh state");
        fresh.send("run",11,{budget:5000,order:[0,1]});const terminal=await fresh.wait(11,"terminal");
        must(terminal.state==="linked-result"&&terminal.observation.counter==="13","replacement actual result");
      }finally{fresh.w.terminate();}
      return {step:step.observation.steps,cancelledSteps:cancelled.observation.steps,reset:reset.observation.steps,
        normalResult:result.observation.counter,normalSourceSHA256:result.observation.sourceSHA256,normalELFSHA256:result.observation.elfSHA256,
        activeTerminationAndReplacement:true};
    }finally{h.w.terminate();}
  });
  assert.equal(requests,beforeOffline);
  const strip=({elf,instructions,symbols,...other})=>({...other,linkedResult:symbols.inspect_result??symbols.after_c});
  console.log(JSON.stringify({mainHead,authoredHead,chromium:browser.version(),
    selected:{glue:runtimes.selected.jsSHA256,wasm:runtimes.selected.wasmSHA256,checkpoint:selectedMetadata},
    cumulative:{glue:runtimes.cumulative.jsSHA256,wasm:runtimes.cumulative.wasmSHA256,checkpoint:candidateCheckpoint.metadata,exportsRetained:runtimes.selected.exports.length},
    builds:[...cases,single,timer,fpCase,mixedCase].map(strip),pairRows,singleHartBaseline:out,
    offline:{cached,manifest,serverRequests:requests-beforeOffline,lifecycle}},null,2));
  await context.close();
}finally{await browser.close();server.closeAllConnections();await new Promise(ok=>server.close(ok));}
