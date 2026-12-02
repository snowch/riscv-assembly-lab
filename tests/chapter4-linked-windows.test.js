// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build} from "../tools/course-runner.js";
import {boundedDataWindow} from "../site/course/named-data-window.js";
const ids=["addresses-and-values","load-store-eight-bytes","memory-widths-and-endian","alignment-and-target-behavior","array-indexing","pointer-reversal","bounded-strings","record-layout","array-string-library"];
const config=async id=>{
  const html=await readFile(new URL("../site/lessons/"+id+"/index.html",import.meta.url),"utf8");
  return JSON.parse(html.match(/<script[^>]*id="lesson-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
};
test("pinned current linked ELF metadata covers all scoped authored IV byte windows",async()=>{
  let observed=0;
  for(const id of ids){
    const lesson=await config(id);
    for(const [key,source,regions] of [["explore",lesson.starter,lesson.chapterFourMemory?.regions],
      ...Object.entries(lesson.chapterDrafts).map(([key,d])=>[key,d.starter,d.memoryObservation?.regions??lesson.chapterFourMemory?.regions])]){
      if(id==="array-indexing"&&key==="exclusive-count")continue; // independent register-only draft
      const current=await build(source,lesson);
      for(const r of lesson.memoryReference?[{name:"lesson_data",length:24}]:regions){
        const window=boundedDataWindow(current,r.name,r.length);
        assert.equal(window?.length,r.length,id+" "+key+" "+r.name);
        assert.ok(window.extent>=r.length);
        observed++;
      }
    }
  }
  assert.equal(observed,47);
});
test("pinned linked metadata tracks valid shortened and relocated current declarations",async()=>{
  const lesson=await config("pointer-reversal");
  const shortened=lesson.starter.replace("array: .dword 1,2,3,4,5","array: .dword 1,2,3,4").replace("count: .dword 5","count: .dword 4");
  const original=await build(lesson.starter,lesson),edited=await build(shortened,lesson);
  assert.equal(boundedDataWindow(original,"array",40).length,40);
  assert.equal(boundedDataWindow(edited,"array",40).length,32);
  const row=boundedDataWindow(edited,"array",40),guard=boundedDataWindow(edited,"guard_right",8);
  assert.equal(row.address+32n,guard.address);
  const relocated=await build(shortened.replace("guard_left:",".zero 8\nguard_left:"),lesson);
  const relocatedRow=boundedDataWindow(relocated,"array",40);
  assert.equal(relocatedRow.address,row.address+8n);assert.equal(relocatedRow.length,32);
});
