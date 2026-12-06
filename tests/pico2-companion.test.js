// Copyright © 2026 Christopher Snow
import {gunzipSync} from "node:zlib";
import {picoHostProjectSource,picoSdkConfig} from "../site/pico2/host-project-source.js";
import {compilePicoC,preprocessPicoAssembly} from "../site/pico2/c-compiler.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildProgram } from "../site/build.js";
import { pico2Uf2 } from "../site/pico2/uf2.js";
import { sharedPicoSource, picoTargetSupport } from "../site/pico2/shared-source.js";
import { escape } from "../site/course/html.js";
import { picoProjectSource } from "../site/pico2/project-source.js";
import { tool, picoCCompiler } from "../tools/node-toolchain.js";

const root = new URL("../site/", import.meta.url), read = path => readFile(new URL(path, root));
const companions = JSON.parse(await readFile(new URL("../content/pico2/companions.json", import.meta.url)));
const catalogue = JSON.parse(await read("course/catalog.json"));
const firmwareAssets = {
  as: await read("vendor/binutils/as-new.wasm"),
  ld: await read("vendor/binutils/ld-new.wasm"),
  target: "pico2", script: (await read("pico2/runtime.ld")).toString(),
  objects: { "runtime.o": new Uint8Array(await read("pico2/runtime.o")) }
};
const factories = { as: await tool("as"), ld: await tool("ld") };
const build = (id, source, outputs, memory) => buildProgram(sharedPicoSource(source, outputs, memory), firmwareAssets, factories, id + "-pico2.s");
const multicoreRuntime=new Uint8Array(await read("pico2/runtime-multicore.o"));
const buildProject = async (project, outputs, memory, multicore=false, allowC=false) => {
  const {filename,source,cSources,...options}=picoProjectSource(project,outputs,memory,allowC);
  if(cSources?.length){const factory=await picoCCompiler(),wasm=await WebAssembly.compile(await read("vendor/pico-gcc/cc1.wasm"));
    for(const file of cSources){const compiled=await compilePicoC(file,wasm,factory);options.asmSources.push({name:compiled.name,source:compiled.source});}
  }
  return buildProgram(source,{...firmwareAssets,...options,...(multicore?{objects:{"runtime.o":multicoreRuntime}}:{})},factories,filename);
};
function verify(elf) {
  assert.equal(elf[4], 1, "ELF32");
  const bytes = pico2Uf2(elf);
  assert.ok(bytes.length > 512);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(view.getUint32(0, true), 0x0a324655);
  assert.equal(view.getUint32(512 + 28, true), 0xe48bff5a, "RP2350 RISC-V family");
  return bytes;
}
function dataFrom(html) {
  return JSON.parse(html.match(/id="lesson-data">([\s\S]*?)<\/script>/)[1]);
}
test("each enabled Pico target compiles the actual single editor source unchanged", async () => {
  for (const [id, {outputs,memory,project,drafts,standalone,external,multicore,cCompiler,host,sdkProfile}] of Object.entries(companions)) {
    assert.ok(catalogue.some(x=>x.id===id),id);
    const html = (await read(standalone?"playground/index.html":"lessons/" + id + "/index.html")).toString();
    if(standalone){
      assert.ok(html.includes('data-companion="'+id+'"'));
      assert.equal((html.match(/<textarea id="source"/g)||[]).length,1);
      verify((await build(id,(await read("lessons/take-program-outside/sum.s")).toString(),outputs,memory)).elf);
      continue;
    }
    if(external){
      assert.equal((html.match(/<textarea id="external-source"/g)||[]).length,1,id);
      assert.ok(!html.includes('id="run"'),id);
      assert.ok(html.includes('data-companion="'+id+'"'),id);
      const context=JSON.parse(html.match(/id="external-lesson-data">([\s\S]*?)<\/script>/)[1]);
      for(const [draft,entry] of Object.entries(context.externalDrafts)){
        if(drafts&&!drafts.includes(draft))continue;
        verify((await build(id,entry.source,outputs,memory)).elf);
      }
      continue;
    }
    if (companions[id].buildLocation === "playground") {
      assert.ok(html.includes('id="open-lesson-playground"'), id);
      assert.ok(!html.includes('id="pico-companion-build"'), id);
      const playground = (await read("playground/index.html")).toString();
      const profiles = JSON.parse(playground.match(/id="playground-firmware">([\s\S]*?)<\/script>/)[1]);
      assert.deepEqual(profiles[id], companions[id]);
    } else assert.ok(html.includes('data-companion="' + id + '"'), id);
    assert.equal((html.match(/<textarea id="source"/g)||[]).length,1,id);
    assert.ok(!html.includes('pico-companion-source'),id);
    const context=dataFrom(html);
    if(host){
      assert.ok(!html.includes('id="run"'),id);
      const bundle=JSON.parse(gunzipSync(await read("pico2/sdk-headers.json.gz")));
      const compiler=await picoCCompiler(),module=await WebAssembly.compile(await read("vendor/pico-gcc/cc1.wasm"));
      const sdk=picoSdkConfig(bundle,sdkProfile);
      const runtime=sdkProfile==="led"?new Uint8Array(await read("pico2/runtime-no-usb.o")):sdkProfile==="multicore"?multicoreRuntime:firmwareAssets.objects["runtime.o"];
      for(const [draft,project] of Object.entries(context.projectDrafts)){
        const data=picoHostProjectSource(project,sdkProfile),compiled=await compilePicoC(data.cSources[0],module,compiler,sdk);
        for(const file of data.assemblySources){const asm=await preprocessPicoAssembly(file,module,compiler,sdk);data.asmSources.push({name:asm.name,source:asm.source});}
        const result=await buildProgram(compiled.source,{...firmwareAssets,...data,wrapSymbols:sdk.wrap,objects:{"runtime.o":runtime}},factories,data.filename);
        verify(result.elf);assert.equal(result.diagnostics,"",id+":"+draft);
      }
      continue;
    }
    assert.equal(context.kind,"program",id);
    if(project){
      for(const [draft,files] of Object.entries(context.projectDrafts)){
        if(drafts && !drafts.includes(draft))continue;
        if(id==="object-unresolved-symbols"&&["missing","local","exercise"].includes(draft)){
          await assert.rejects(buildProject(files,outputs,memory),/undefined reference|linking failed/i,id+":"+draft);continue;
        }
        if(id==="pc-relative-relocations"&&draft==="exercise"){
          await assert.rejects(buildProject(files,outputs,memory),/dangerous relocation|linking failed/i);continue;
        }
        if(id==="mixed-project-repair"&&draft==="linkError"){await assert.rejects(buildProject(files,outputs,memory,false,true),/undefined reference|linking failed/i);continue;}
        let submitted=files;
        if (id==="array-statistics" && draft==="explore"){
          await assert.rejects(async()=>buildProject(files,outputs,memory),/Enter code/);
          continue;
        }
        if(id==="debug-statistics" && draft==="explore"){
          await assert.rejects(buildProject(files,outputs,memory),/TODO|assembly failed/i);
          continue;
        }
        if(id==="separate-caller"){
          await assert.rejects(buildProject(files,outputs,memory),/undefined reference|linking failed/i);
          submitted=structuredClone(files);
          const folder="separate-caller-"+draft.replace(/-practice$/,"");
          submitted.files.find(f=>f.name==="stats.s").source=await readFile(new URL("../content/chapter-14/"+folder+"/stats.s",import.meta.url),"utf8");
        }
        const {elf,diagnostics}=await buildProject(submitted,outputs,memory,multicore,cCompiler);
        assert.equal(verify(elf).length%512,0,id+":"+draft);
        assert.doesNotMatch(diagnostics,/end of file not at end of a line/i,id+":"+draft);
      }
      continue;
    }
    const source=id==="write-your-own-program" ? (await read("lessons/take-program-outside/sum.s")).toString() : context.starter;
    const {prefix,suffix}=picoTargetSupport(outputs,memory);
    assert.equal(sharedPicoSource(source,outputs,memory),prefix+source+"\n"+suffix+"\n");
    if(!drafts || drafts.includes("explore")){
      const {elf,diagnostics}=await build(id,source,outputs,memory);
      assert.doesNotMatch(diagnostics,/end of file not at end of a line/i,id);
      assert.equal(verify(elf).length%512,0,id);
    }
    if(drafts || ["addresses-and-values","load-store-eight-bytes","pointer-reversal","record-layout","stack-arguments-recursion"].includes(id)){
      for(const [draft,entry] of Object.entries(context.chapterDrafts??{})){
        if(drafts && !drafts.includes(draft))continue;
        verify((await build(id,entry.starter,outputs,memory)).elf);
      }
    }
  }
});
test("single message edit is included in linked Pico firmware; invalid code fails", async () => {
  const source=(await read("hello.s")).toString();
  const marker="One editor; two build targets!";
  const code=source.replace("Hello, RISC-V!",marker);
  const {elf}=await build("hello-world",code,companions["hello-world"].outputs);
  const bytes=verify(elf);
  const flash=Buffer.concat(Array.from({length:bytes.length/512-1},(_,i)=>bytes.subarray((i+1)*512+32,(i+1)*512+288)));
  assert.ok(flash.includes(Buffer.from(marker+"\n")));
  await assert.rejects(build("hello-world","not_a_riscv_instruction",[]),/unrecognized opcode|assembly failed/i);
});
test("every canonical lesson has exactly one declared board coverage status", async () => {
  const rows=JSON.parse(await read("pico2/lesson-coverage.json"));
  assert.deepEqual(rows.map(row=>row.id),catalogue.map(row=>row.id));
  assert.equal(new Set(rows.map(row=>row.id)).size,catalogue.length);
  assert.equal(rows.filter(row=>row.mode==="browser-build").length,catalogue.length);
  assert.equal(rows.filter(row=>row.comparison).length,16);
  for(const row of rows.filter(row=>row.comparison))assert.equal(companions[row.id].comparison,true);
  assert.equal(rows.filter(row=>row.mode==="host-build").length,0);
  assert.equal(Object.values(companions).filter(x=>x.host).length,9);
  for(const row of rows){
    assert.ok(row.next.trim(),row.id);
    assert.ok(Array.isArray(row.patterns),row.id);
    if(row.mode==="browser-build"||row.mode==="host-build"){assert.ok(row.patterns.length,row.id);assert.ok(row.observation,row.id);}
    const html=(await read("lessons/"+row.id+"/index.html")).toString();
    assert.ok(!html.includes("pico-companion-source"),row.id);
    if(row.mode!=="browser-build")assert.ok(!html.includes('data-companion="'+row.id+'"'),row.id);
  }
});

test("Meet the machine reports the three actual source registers in serial output", async () => {
  const id="meet-the-machine", {outputs}=companions[id];
  assert.deepEqual(outputs.map(o=>o.register),["t0","t1","t2"]);
  const html=(await read("lessons/"+id+"/index.html")).toString();
  assert.ok(html.includes('id="open-lesson-playground"'));
  assert.ok(!html.includes('id="pico-companion-build"'));
  const source=dataFrom((await read("lessons/"+id+"/index.html")).toString()).starter;
  const {elf,diagnostics}=await build(id,source,outputs);
  assert.doesNotMatch(diagnostics,/end of file not at end of a line/i);
  const uf2=verify(elf);
  const flash=Buffer.concat(Array.from({length:uf2.length/512-1},(_,i)=>uf2.subarray((i+1)*512+32,(i+1)*512+288)));
  for(const r of ["t0","t1","t2"])assert.ok(flash.includes(Buffer.from(r+": \0")),r);
});


test("bounded strings captures only its named byte ranges at exit, with the same editor source", async () => {
  const id="bounded-strings", {outputs,memory}=companions[id];
  assert.deepEqual(memory.map(m=>[m.symbol,m.bytes]),[["source",8],["dest",8],["guard",1]]);
  const html=(await read("lessons/"+id+"/index.html")).toString();
  assert.ok(html.includes("Pico 2 report: t4, t6, source, dest, guard"));
  assert.ok(html.includes("Other memory is not reported automatically."));
  const source=dataFrom(html).starter;
  const edited=source.replace("72,105,0","65,66,0");
  const {elf,diagnostics}=await build(id,edited,outputs,memory);
  assert.doesNotMatch(diagnostics,/end of file not at end of a line/i);
  const uf2=verify(elf);
  const flash=Buffer.concat(Array.from({length:uf2.length/512-1},(_,i)=>uf2.subarray((i+1)*512+32,(i+1)*512+288)));
  for (const m of memory) assert.ok(flash.includes(Buffer.from(m.label+": \0")),m.label);
  assert.ok(flash.includes(Buffer.from([65,66,0,81,82,83,84,85])));
  await assert.rejects(build(id,edited.replaceAll("guard","other_guard"),outputs,memory),/undefined reference|link failed/i);
  assert.throws(()=>picoTargetSupport(outputs,[{symbol:"guard",label:"guard",bytes:65}]),/Invalid Pico 2 memory/);
});


test("Pico project builds assemble separate current files, including edits outside the active file", async () => {
  const entry=companions["linker-relaxation"];
  const data=dataFrom((await read("lessons/linker-relaxation/index.html")).toString());
  const project=structuredClone(data.projectDrafts.explore);
  const original=await buildProject(project,entry.outputs,entry.memory);
  const helper=project.files.find(f=>f.name==="increment.s");
  helper.source=helper.source.replace("addi a0,a0,1","addi a0,a0,9");
  const changed=await buildProject(project,entry.outputs,entry.memory);
  assert.notDeepEqual(original.elf,changed.elf);
  verify(changed.elf);
  helper.source=helper.source.replaceAll("increment","renamed");
  await assert.rejects(buildProject(project,entry.outputs,entry.memory),/undefined reference|linking failed/i);
});

test("mutable-memory reports execute the editor once and repeat only the captured report",()=>{
  const {outputs,memory}=companions["pointer-reversal"];
  const {prefix,suffix}=picoTargetSupport(outputs,memory);
  assert.match(prefix,/\.equ LAB_PICO2, 1/);
  const main=suffix.slice(suffix.indexOf("main:"),suffix.indexOf(".size main"));
  assert.match(main,/call pico_lesson[\s\S]*\.Lpico_repeat:/);
  assert.equal((main.match(/call pico_lesson/g)||[]).length,1);
  assert.doesNotMatch(main.slice(main.indexOf(".Lpico_repeat:")),/call pico_lesson/);
});

test("opening lessons explain only their current board observation and link to exact inspectable support",async()=>{
  const appendix=(await read("pico2/how-code-runs.html")).toString();
  for(const id of ["hello-world","meet-the-machine","source-to-machine"]){
    const html=(await read("lessons/"+id+"/index.html")).toString();
    if (id === "hello-world") {
      assert.ok(html.includes("Download for Pico 2"));
      assert.ok(html.includes("pico2/how-code-runs.html#"+id));
    } else {
      assert.ok(html.includes('id="open-lesson-playground"'));
      assert.ok(!html.includes('id="pico-companion-build"'));
    }
    assert.ok(!html.includes('id="pico-support-code"'),id);
    assert.ok(!html.includes('id="pico-support-details"'),id);
    const {prefix,suffix}=picoTargetSupport(companions[id].outputs,companions[id].memory);
    const section=appendix.match(new RegExp('<section id="'+id+'">([\\s\\S]*?)</section>'))?.[1];
    assert.ok(section,id);
    assert.ok(section.includes(escape(prefix+"\n# The current editor source is inserted here, unchanged.\n"+suffix+"\n")),id);
    assert.ok(!html.includes("LAB_PICO2 is set for Pico builds."),id);
    assert.ok(!html.includes("Other xv6 system calls and RV64-only instructions are unsupported"),id);
  }
});
