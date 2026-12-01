// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {readFile} from "node:fs/promises";import {build} from "../tools/course-runner.js";
const ids=["privilege-csr","elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch","sv39-page-walk","guard-page-fault","tlb-sfence","ascii-uppercase"],file=n=>readFile(new URL("../content/chapter-11/"+n,import.meta.url),"utf8");
for(const id of ids)test(id+" authored source, explicit gate and actual assembled complete source",async()=>{
 const c=JSON.parse(await file(id+".json"));assert.equal(c.id,id);assert.equal(c.module,"chapter-11");assert.ok(c.before.length&&c.experiment.task&&c.integrationGate);assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
 let inputs=[];if(c.kind==="program"){assert.ok(c.foldSource&&c.observe.includes(c.result));inputs=[c.sourceFile,...Object.values(c.chapterDrafts).map(x=>x.sourceFile)];}else{assert.equal(c.kind,"conceptual-model");assert.match(c.integrationGate,/no Run/i);if(c.actualDiagnostic)inputs.push(c.actualDiagnostic.sourceFile);}
 for(const n of inputs){const s=await file(n);if(n.endsWith("-blank.s")){assert.equal(s,"");continue;}assert.match(s,/^_start:$/m);assert.match(s,/^inspect_result:$/m);assert.doesNotMatch(s,/__COURSE_(?:DONE|STATE)__|RVLAB_STATE|\.incbin|\.include/);const b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);}
 if(id==="timer-context-switch")assert.equal(c.timerActivity.state,"SPEC_REQUIRED");
});

test("11.9 authored integration specifies actual byte and count co-primary results",async()=>{
 const lesson=JSON.parse(await file("ascii-uppercase.json"));
 const observed=lesson.outputObservation;
 assert.deepEqual(observed.primary,["actual output bytes","returned byte count"]);
 assert.equal(observed.symbol,"output");
 assert.equal(observed.capacity,32);
 assert.equal(observed.lengthRegister,"t2");
 assert.equal(observed.countRegister,lesson.result);
 assert.equal(observed.checkpoint,"inspect_result");
 assert.equal(observed.watchBaseRegister,"t1");
 assert.equal(observed.watchWidth,8);
 assert.match(observed.binding,/current linked artifact/);
 assert.match(lesson.firstRun,/count tells you how many bytes write accepted/);
 assert.match(lesson.firstRun,/41 5a 30 39 21 0a/);
 assert.match(observed.rawLimitation,/00 ff.*count 2/);
 assert.match(observed.invalidLength,/no output store or write service/);
 assert.equal(lesson.chapterDrafts.reference.task,"Reveal after attempt.");
 assert.match(await file(lesson.sourceFile),/# TODO: read input byte/);
 assert.equal(await file(lesson.chapterDrafts.blank.sourceFile),"");
});
