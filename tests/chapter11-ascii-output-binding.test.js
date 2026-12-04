// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {build} from "../tools/course-runner.js";
import {linkedAsciiOutput,sampleAsciiOutput,currentAsciiOutput} from "../site/course/ascii-output.js";
import {readElf} from "../site/course/elf.js";
const lesson=JSON.parse(await readFile(new URL("../content/chapter-11/ascii-uppercase.json",import.meta.url),"utf8"));
lesson.asciiReference=true;
const reference=await readFile(new URL("../content/chapter-11/ascii-uppercase-reference.s",import.meta.url),"utf8");
test("11.9 actual linked output symbol and mapped 32-byte extent for ordinary complete inputs",async()=>{
 for(const input of ['.ascii ""','.ascii "aZ09!\\n"','.ascii "'+"a".repeat(32)+'"','.byte 0,255']){
  const source=reference.replace('.ascii "aZ09!\\n"',input),built=await build(source,lesson),elf=readElf(built.elf);
  const bound=linkedAsciiOutput(lesson,elf,built.segments);
  assert.ok(bound);assert.equal(bound.address,elf.symbols.get("output").value);
  assert.equal(bound.pc,elf.symbols.get("inspect_result").value);assert.equal(bound.capacity,32);
  assert.deepEqual(built.asciiOutputBinding,bound);
 }
});
test("11.9 bounded sample stays current only at matching actual checkpoint, address and run/pause",()=>{
 const binding={name:"output",address:69640,capacity:32,checkpoint:"inspect_result",pc:65580};
 const registers={t1:"0x11008",t2:"0x6",s0:"0x6"};
 let reads=0;
 const args={lesson,binding,registers,pc:binding.pc,runRevision:2,pauseId:1,observe:(address,count)=>{
  reads++;assert.equal(address,69640n);assert.equal(count,32);return [65,90,48,57,33,10,...Array(26).fill(0)];
 }};
 const observed=sampleAsciiOutput(args);
 assert.deepEqual(observed.bytes,[65,90,48,57,33,10]);assert.equal(observed.count,"6");assert.equal(reads,1);
 // Ordinary missing/current identity records are unavailable, no extra read.
 assert.equal(sampleAsciiOutput({...args,binding:null}),null);
 assert.equal(sampleAsciiOutput({...args,pc:65576}),null);
 assert.equal(sampleAsciiOutput({...args,registers:{...registers,t1:"0x11000"}}),null);assert.equal(reads,1);
 const view={state:{asciiOutput:observed,registers},build:{asciiOutputBinding:binding},paused:true,busy:false,stale:false,source:reference,buildSource:reference,runRevision:2,pauseId:1,pc:binding.pc};
 assert.equal(currentAsciiOutput(view),observed);
 for(const delta of [{stale:true},{busy:true},{paused:false},{runRevision:3},{pauseId:2},{source:reference+"\n"},{pc:65576}])assert.equal(currentAsciiOutput({...view,...delta}),null);
});
