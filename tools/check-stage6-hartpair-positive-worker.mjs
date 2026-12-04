// Scoped positive runtime integration regression on the existing production
// worker and actual complete sources. No learner route or controller change.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
import {fileURLToPath} from "node:url";
import {resolve,extname,sep} from "node:path";
import {chromium} from "playwright";

const root=fileURLToPath(new URL("../site/",import.meta.url));
const fixture=(folder,file)=>readFile(new URL("../tests/fixtures/"+folder+"/"+file,import.meta.url),"utf8");
const content=(folder,file)=>readFile(new URL("../content/"+folder+"/"+file,import.meta.url),"utf8");
const sha=b=>createHash("sha256").update(b).digest("hex");
const ixSource=await readFile(process.argv[2],"utf8");
const fp=await fixture("runtime-fp-lesson-ops","arithmetic.s");
const caller=await fixture("runtime-hard-float","caller.s"),bridge=await fixture("runtime-hard-float","bridge.c");
const bootFiles=await Promise.all(["lesson.s","lab.ld"].map(async name=>({name,source:await content("chapter-12/boot-print",name)})));
const timer=await fixture("runtime-baremetal-qualification/uart-timer-counter","lesson.s");
const timerLinker=await fixture("runtime-baremetal-qualification/uart-timer-counter","lab.ld");
const wasmHash="0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc";
assert.equal(sha(await readFile(resolve(root,"vendor/runtime/riscv_emu_rust_wasm_bg.wasm"))),wasmHash);
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,"http://127.0.0.1").pathname;
    if(path==="/"){res.setHeader("Content-Type","text/html");return res.end("<!doctype html><title>Positive runtime regression</title>");}
    const file=resolve(root,"."+path);
    if(!file.startsWith(root.endsWith(sep)?root:root+sep))throw Error("Not a site file");
    res.setHeader("Content-Type",{".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".wasm":"application/wasm",".ld":"text/plain"}[extname(file)]??"application/octet-stream");
    res.end(await readFile(file));
  }catch{if(!res.headersSent)res.statusCode=404;res.end();}
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
  const p=await browser.newPage();
  await p.goto("http://127.0.0.1:"+server.address().port+"/");
  const observations=await p.evaluate(async({ixSource,fp,caller,bridge,bootFiles,timer,timerLinker})=>{
    const must=(v,label)=>{if(!v)throw Error(label);};
    const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return new Uint8Array(await r.arrayBuffer());};
    const paths={as:"vendor/binutils/as-new.wasm",ld:"vendor/binutils/ld-new.wasm",objdump:"vendor/binutils/objdump.wasm",compiler:"vendor/compiler/tcc.wasm",runtime:"vendor/runtime/riscv_emu_rust_wasm_bg.wasm",kernel:"images/kernel",disk:"images/fs.img"};
    const prepared=Object.fromEntries(await Promise.all(Object.entries(paths).map(async([k,v])=>[k,await get(v)])));
    prepared.script=await(await fetch("course/user.ld")).text();
    prepared.checkpoint={metadata:await(await fetch("images/boot-checkpoint.json")).json(),bytes:await get("images/boot-checkpoint.bin")};
    prepared.cacheKey="stage6-hartpair-positive-"+crypto.randomUUID();
    function run(payload,onSnapshot,onDone){
      return new Promise((resolve,reject)=>{
        const w=new Worker("/course/worker.js"),info={built:null,snapshots:[],phases:[],output:"",park:null,done:false};
        const timeout=setTimeout(()=>end(Error("positive worker timeout")),90000);
        function end(error,val){clearTimeout(timeout);w.terminate();error?reject(error):resolve(val);}
        w.onerror=e=>end(Error(e.message));
        w.onmessage=({data:m})=>{
          try{
            if(m.type==="error")return end(Error(m.message??m.error));
            if(m.type==="phase")info.phases.push(m.message);
            if(m.type==="built")info.built=m;
            if(m.type==="output")info.output+=m.text;
            if(m.type==="park")info.park=m;
            if(m.type==="snapshot"){info.snapshots.push(m);onSnapshot(info,m,w);}
            if(m.type==="done"){info.done=true;onDone(info);end(null,info);}
          }catch(e){end(e);}
        };
        w.postMessage({...payload,prepared});
      });
    }
    const summary=(info)=>({phases:info.phases,output:info.output,actualDone:info.done,
      entry:info.built.entry,bytes:info.built.bytes,
      snapshots:info.snapshots.map(m=>({pc:m.pc,pauseId:m.pauseId,state:m.state?.fpObservation??null,
        t0:m.state?.registers?.t0??null,s0:m.state?.registers?.s0??null,s1:m.state?.registers?.s1??null})),
      park:info.park?{arrivalPC:info.park.arrivalPC,supported:info.park.supported,observedBytes:info.park.observedBytes}:null});
    const symbol=(info,name)=>BigInt(info.built.symbols.find(s=>s.name===name).address);
    function direct(info,m){
      const f=m.state.fpObservation,id=info.built.fpIdentity;
      must(f?.available&&f.source==="architectural-user-fpr"&&f.pc===m.pc&&f.pauseId===m.pauseId,"actual current direct FPR");
      must(f.runId===id.runId&&f.elfSHA256===id.elfSHA256&&f.programSHA256===id.programSHA256,"direct identity match");
      return f;
    }
    const standard={lesson:{id:"source-to-machine",kind:"program",language:"asm",memory:"data"},debug:true,startAtBreakpoint:true};
    const fpRun=await run({...standard,source:fp,observeUserFp:true,breakpoints:{symbols:["inspect_result"]},requiredResult:true},(info,m,w)=>{
      must(BigInt(m.pc)===symbol(info,"inspect_result"),"FP result checkpoint");
      const f=direct(info,m);must(BigInt(f.registers[2])===0xffffffff3f800000n&&BigInt(f.registers[3])===0xffffffff3f800001n&&f.fflags===1,"positive FP result");
      w.postMessage({action:"continue"});
    },info=>must(info.snapshots.length===1,"FP one actual pause"));
    const ixRows=[];
    for(const [src,expected] of [[ixSource,[7,12,10]],[ixSource.replace("c.li t0,7","c.li t0,3").replace("addi t0,t0,5","addi t0,t0,4").replace("c.addi t0,-2","c.addi t0,-1"),[3,7,6]]]){
      const ix=await run({...standard,source:src,breakpoints:{symbols:["_start","inspect_result"]}},(info,m,w)=>{
        const n=info.snapshots.length-1,pc=BigInt(m.pc),start=symbol(info,"_start");
        must(pc===start+[0n,2n,6n,8n][n],"actual mixed-width PC");
        if(n)must(BigInt(m.state.registers.t0)===BigInt(expected[n-1]),"actual mixed-width t0");
        w.postMessage({action:n<3?"step":"continue"});
      },info=>must(info.snapshots.length===4,"actual start and three mixed-width steps"));
      ixRows.push(summary(ix));
    }
    const mixedProject={entry:"caller.s",files:[{name:"caller.s",source:caller},{name:"bridge.c",source:bridge}]};
    const mixed=await run({...standard,source:caller,project:mixedProject,observeUserFp:true,breakpoints:{symbols:["after_c"]}},(info,m,w)=>{
      must(BigInt(m.pc)===symbol(info,"after_c"),"actual C return");
      const f=direct(info,m);must(BigInt(f.registers[10])===0x401c000000000000n,"actual C/D return");
      w.postMessage({action:"continue"});
    },info=>must(info.snapshots.length===1,"one C/D return pause"));
    const project={entry:"lesson.s",files:bootFiles,buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}};
    const bare={lesson:{id:"boot-print",kind:"program",language:"asm",target:"bare-metal",memory:"stack",baremetalReference:true},debug:true,startAtBreakpoint:true,breakpoints:{symbols:["inspect_result"]},requiredResult:true};
    const uart=await run({...bare,source:bootFiles[0].source,project,projectOperation:1,projectMode:"run"},(info,m,w)=>{
      must(BigInt(m.pc)===symbol(info,"inspect_result"),"actual typed UART result");
      w.postMessage({action:"continue",projectOperation:1});
    },info=>must(info.output.replaceAll("\r","")==="Hello, UART!\n"&&info.park,"actual typed UART park completion"));
    const timerRun=await run({...bare,source:timer,linkerSource:timerLinker,lesson:{...bare.lesson,id:"uart-timer-counter"}},(info,m,w)=>{
      must(BigInt(m.pc)===symbol(info,"inspect_result"),"actual timer result");
      must(BigInt(m.state.registers.s0)===3n&&BigInt(m.state.registers.s1)===3n,"actual three valid interrupts and consumed counter");
      w.postMessage({action:"continue"});
    },info=>{
      // Current finishPark reports an explicit bounded UART-drain park only for
      // the qualified 12.1 boot-print route. Timer remains a scoped actual
      // linked-counter and ordinary completion regression; newline may be pending.
      must(info.done&&/^1\n2\n3\n?$/.test(info.output.replaceAll("\r","")),"actual timer UART completion: "+JSON.stringify(info.output));
    });
    return {fp:summary(fpRun),mixedWidth:ixRows,mixedAssemblyC:summary(mixed),typedUart:summary(uart),timer:summary(timerRun)};
  },{ixSource,fp,caller,bridge,bootFiles,timer,timerLinker});
  console.log(JSON.stringify({chromium:browser.version(),wasmSHA256:wasmHash,
    sourceSHA256:{fp:sha(fp),ix:sha(ixSource),caller:sha(caller),bridge:sha(bridge),uart:sha(bootFiles[0].source),timer:sha(timer)},observations},null,2));
}finally{await browser.close();server.closeAllConnections();await new Promise(ok=>server.close(ok));}
