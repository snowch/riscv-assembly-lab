// Scoped C qualification: current production build helper, previously accepted
// prototype binary, and selected current single-hart binary remain distinct.
// Only ordinary positive authored AMO addition and single-hart LR/SC.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const [main, authored, prototype] = process.argv.slice(2).map(p=>resolve(p));
assert.ok(main&&authored&&prototype,"Usage: node check-current-positive-parity.mjs CURRENT_MAIN AUTHORED_X PROTOTYPE_WEB");
const commit=path=>execFileSync("git",["-C",path,"rev-parse","HEAD"],{encoding:"utf8"}).trim();
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const mainHead="dc9ec80ba99a2899e52d07faa987cc7ee5fc3651";
const authoredHead="495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4";
assert.equal(commit(main),mainHead);assert.equal(commit(authored),authoredHead);
const imp=path=>import(pathToFileURL(join(main,path)).href);
const {buildLesson}=await imp("site/course/builder.js");
const {readElf}=await imp("site/course/elf.js");
const {validateProject}=await imp("site/course/project-builder.js");
const {tool}=await imp("tools/node-toolchain.js");
const load=(path)=>readFile(join(main,"site",path));
const assets=Object.fromEntries(await Promise.all([["as","as-new.wasm"],["ld","ld-new.wasm"],["objdump","objdump.wasm"]].map(async ([name,file])=>[name,await load("vendor/binutils/"+file)])));
const factories=Object.fromEntries(await Promise.all(["as","ld","objdump"].map(async name=>[name,await tool(name)])));
const runtimePaths={selected:join(main,"site/vendor/runtime"),prototype};
const expected={
  selected:["503ab01a18c755bfb7798c4fb355ae533706737f0cfa2d59e05a1cd78b291583","01759512e75181040300b1980d32f9cdac7f65d59a3da24bb550a128cb219ec1"],
  prototype:["a19117f5ed6edad283a9e03a983804feccd18e7bcf39cdba58ea42ac2dd3b253","fcbd27ae3692a095a25f74dd14f11ce9643fb10438164491b1c897dff9a4888b"],
};
const runtime={};
for(const [name,root] of Object.entries(runtimePaths)){
  const js=await readFile(join(root,"riscv_emu_rust_wasm.js"));
  const wasm=await readFile(join(root,"riscv_emu_rust_wasm_bg.wasm"));
  assert.deepEqual([sha(js),sha(wasm)],expected[name],"Use the exact already-qualified binary; don't substitute/rebuild");
  runtime[name]={js,wasm,hashes:expected[name],
    exports:WebAssembly.Module.exports(new WebAssembly.Module(wasm)).filter(e=>e.name.startsWith("chapterxhartpair")).map(e=>e.name)};
}
assert.equal(runtime.selected.exports.length,0,"Current selected target lacks Chapter X hart-pair API");
assert.ok(runtime.prototype.exports.length>0);
const readSource=(folder,file)=>readFile(join(authored,"content/chapter-10",folder,file),"utf8");
const starter=await readSource("atomic-add","lesson.s");
const script=await readSource("atomic-add","lab.ld");
// Check the genuine target request against the current shared validator;
// do not silently substitute the xv6 ABI to make this pass.
let projectGate;
try{
  validateProject({entry:"lesson.s",files:[{name:"lesson.s",source:starter},{name:"lab.ld",source:script}],
    buildOptions:{march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
}catch(e){projectGate=e.message;}
assert.match(projectGate,/RV64GC\/LP64D/);
const historical=JSON.parse(await readFile(new URL("chromium-observations.json",import.meta.url),"utf8"));
assert.equal(historical.authoredHead,authoredHead);
assert.equal(historical.linkerSHA256,sha(script));
const compiled=[];
async function build(source,linker,id){
  const lesson={id,kind:"program",language:"asm",target:"bare-metal",numberReadings:"unsigned"};
  // The existing production explicit-bare-metal helper (Chapter XII), not
  // the broader common project path that rejects this target.
  const b=await buildLesson(source,lesson,{}, {...assets,target:"bare-metal",script:linker},factories,"bare-metal");
  assert.equal(b.program,source);
  assert.deepEqual(b.buildOptions.assemblerArgs.slice(0,3),["-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax"]);
  assert.ok(b.buildOptions.linkerArgs.includes("--no-relax"));
  assert.ok(b.buildOptions.linkerArgs.includes("lab.ld"));
  const elf=readElf(b.elf), sym=name=>elf.symbols.get(name)?.value;
  const counter=sym("counter"),result=sym("inspect_result"),entry=sym("_start");
  assert.equal(entry,0x80000000);assert.ok(Number.isSafeInteger(counter)&&counter%8===0);
  assert.ok(Number.isSafeInteger(result));
  return {sourceSHA256:sha(source),linkerSHA256:sha(linker),elfSHA256:sha(b.elf),
    options:b.buildOptions,entry,counter,result,elf:Array.from(b.elf),
    amo:b.disassembly.find(i=>/amoadd\.d\.aqrl/.test(i.text))?.address};
}
for(const [count,initial] of [[1,0],[3,7]]){
  const source=starter.replace(".equ COUNT,1",".equ COUNT,"+count).replace("counter: .dword 0","counter: .dword "+initial);
  const b=await build(source,script,"atomic-add");
  assert.ok(Number.isSafeInteger(b.amo));
  const prior=historical.rows.find(r=>r.id==="atomic-add"&&r.sourceSHA256===b.sourceSHA256&&JSON.stringify(r.order)==="[0,1]");
  assert.ok(prior,"compare exact recorded source, not a different fixture");
  assert.equal(BigInt(prior.resultPC),BigInt(b.result));
  assert.equal(BigInt(prior.final),BigInt(initial+count*2));
  assert.ok(prior.observations.every(r=>BigInt(r.pc)===BigInt(b.amo)));
  compiled.push({...b,id:"atomic-add",count,initial,historicalELFSHA256:prior.elfSHA256,
    historicalOldValues:prior.observations.map(r=>String(BigInt(r.old))),historicalSteps:prior.steps});
}
const singleSource=await readSource("reservation-retry","lesson-single-hart.s");
const singleScript=await readSource("reservation-retry","lab.ld");
compiled.push({...await build(singleSource,singleScript,"reservation-single-hart"),id:"single-hart-lr-sc"});

// Minimal technical browser harness, no new project/controller/learner route.
const server=createServer((req,res)=>{
  if(req.url==="/"){res.setHeader("Content-Type","text/html");return res.end("<!doctype html><title>Bounded current-source qualification</title>");}
  const m=req.url.match(/^\/(selected|prototype)\/(riscv_emu_rust_wasm(?:_bg\.wasm|\.js))$/);
  if(!m){res.statusCode=404;return res.end();}
  res.setHeader("Content-Type",m[2].endsWith(".wasm")?"application/wasm":"text/javascript");
  res.end(runtime[m[1]][m[2].endsWith(".wasm")?"wasm":"js"]);
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const browser=await chromium.launch({args:["--no-sandbox"],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
  const page=await browser.newPage();
  await page.goto("http://127.0.0.1:"+server.address().port+"/");
  const observations=await page.evaluate(async compiled=>{
    const must=(condition,label)=>{if(!condition)throw new Error(label);};
    const selected=await import("/selected/riscv_emu_rust_wasm.js");
    await selected.default();
    must(!("ChapterXHartPair" in selected),"selected has no pair");
    const prototype=await import("/prototype/riscv_emu_rust_wasm.js");
    await prototype.default();
    const rows=[];
    for(const b of compiled){
      if(b.id==="single-hart-lr-sc"){
        const vm=selected.WasmRiscv.new();
        try{
          vm.setup_program(new Uint8Array(b.elf));
          must(vm.run_until_breakpoints(new BigUint64Array([BigInt(b.result)]),1000),"selected single-hart linked result");
          const error=new Uint8Array(1), final=vm.load_doubleword(BigInt(b.counter),error);
          must(error[0]===0&&final===1n&&vm.read_register(29)===0n&&vm.read_register(30)===1n,"positive LR/SC result");
          rows.push({id:b.id,engine:"selected-single-hart",pc:String(vm.read_pc()),final:String(final),scStatus:String(vm.read_register(29))});
        }finally{vm.free();}
      }else{
        const machine=prototype.ChapterXHartPair.load(new Uint8Array(b.elf));
        try{
          must(machine.read_ram(BigInt(b.counter))===BigInt(b.initial),"initial data");
          const oldValues=[];
          let steps=0;
          while(machine.snapshot(0)[0]!==BigInt(b.result)&&steps<5000){
            const hart=steps%2, here=machine.snapshot(hart)[0], peer=Array.from(machine.snapshot(1-hart),String);
            const prior=machine.read_ram(BigInt(b.counter));
            must(machine.step(hart),"normal selected step");
            must(JSON.stringify(Array.from(machine.snapshot(1-hart),String))===JSON.stringify(peer),"peer architectural state remained stable");
            if(here===BigInt(b.amo)){
              const returned=machine.snapshot(hart)[6+7], after=machine.read_ram(BigInt(b.counter));
              must(returned===prior&&after===prior+1n,"ordinary AMO old-value and increment");
              oldValues.push(String(returned));
            }
            steps++;
          }
          must(machine.snapshot(0)[0]===BigInt(b.result),"prototype linked result");
          const final=machine.read_ram(BigInt(b.counter));
          must(final===BigInt(b.initial+2*b.count),"two-hart numerical result");
          must(oldValues.length===2*b.count&&new Set(oldValues).size===oldValues.length,"one distinct returned old value per increment");
          rows.push({id:b.id,engine:"accepted-prototype",count:b.count,initial:b.initial,steps,
            resultPC:String(machine.snapshot(0)[0]),final:String(final),oldValues});
        }finally{machine.free();}
      }
    }
    return rows;
  },compiled);
  for(const b of compiled.filter(b=>b.id==="atomic-add")){
    const observed=observations.find(r=>r.id===b.id&&r.count===b.count&&r.initial===b.initial);
    assert.deepEqual(observed.oldValues,b.historicalOldValues);
    assert.equal(observed.steps,b.historicalSteps);
  }
  const buildEvidence=compiled.map(({elf,...rest})=>rest);
  console.log(JSON.stringify({mainHead,authoredHead,chromium:browser.version(),selectedRuntime:{hashes:runtime.selected.hashes,hartPairExports:runtime.selected.exports},
    prototypeRuntime:{hashes:runtime.prototype.hashes,hartPairExports:runtime.prototype.exports},projectGate,
    builds:buildEvidence,observations},null,2));
}finally{await browser.close();server.closeAllConnections();await new Promise(ok=>server.close(ok));}
