// Copyright © 2026 Christopher Snow
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildProgram } from "../site/build.js";
import { pico2Uf2 } from "../site/pico2/uf2.js";
import { sharedPicoSource, picoTargetSupport } from "../site/pico2/shared-source.js";
import { tool } from "../tools/node-toolchain.js";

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
  for (const [id, {outputs,memory}] of Object.entries(companions)) {
    assert.ok(catalogue.some(x=>x.id===id),id);
    const html = (await read("lessons/" + id + "/index.html")).toString();
    assert.ok(html.includes('data-companion="' + id + '"'), id);
    assert.equal((html.match(/<textarea id="source"/g)||[]).length,1,id);
    assert.ok(!html.includes('pico-companion-source'),id);
    const context=dataFrom(html);
    assert.equal(context.kind,"program",id);
    const source=id==="write-your-own-program" ? (await read("lessons/take-program-outside/sum.s")).toString() : context.starter;
    const {prefix,suffix}=picoTargetSupport(outputs,memory);
    assert.equal(sharedPicoSource(source,outputs,memory),prefix+source+"\n"+suffix+"\n");
    const {elf,diagnostics}=await build(id,source,outputs,memory);
    assert.doesNotMatch(diagnostics,/end of file not at end of a line/i,id);
    assert.equal(verify(elf).length%512,0,id);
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
  assert.equal(rows.filter(row=>row.mode==="browser-build").length,Object.keys(companions).length);
  assert.equal(rows.filter(row=>row.mode==="host-build").length,9);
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
  assert.ok(html.includes("Pico 2 report: t0, t1, t2"));
  assert.ok(html.includes("View supplied Pico 2 support code"));
  assert.ok(html.includes("Other registers are not reported automatically."));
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
  assert.throws(()=>picoTargetSupport(outputs,[{symbol:"guard",label:"guard",bytes:33}]),/Invalid Pico 2 memory/);
});
