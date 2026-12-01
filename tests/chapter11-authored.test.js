// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {readFile} from "node:fs/promises";import {build} from "../tools/course-runner.js";
const ids=["privilege-csr","elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch","sv39-page-walk","guard-page-fault","tlb-sfence","ascii-uppercase"],file=n=>readFile(new URL("../content/chapter-11/"+n,import.meta.url),"utf8");
for(const id of ids)test(id+" authored source, explicit gate and actual assembled complete source",async()=>{
 const c=JSON.parse(await file(id+".json"));assert.equal(c.id,id);assert.equal(c.module,"chapter-11");assert.ok(c.before.length&&c.experiment.task&&c.integrationGate);assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
 let inputs=[];if(c.kind==="program"){assert.ok(c.foldSource&&c.observe.includes(c.result));inputs=[c.sourceFile,...Object.values(c.chapterDrafts).map(x=>x.sourceFile)];}else{assert.equal(c.kind,"conceptual-model");assert.match(c.integrationGate,/no Run/i);if(c.actualDiagnostic)inputs.push(c.actualDiagnostic.sourceFile);}
 for(const n of inputs){const s=await file(n);if(n.endsWith("-blank.s")){assert.equal(s,"");continue;}assert.match(s,/^_start:$/m);assert.match(s,/^inspect_result:$/m);assert.doesNotMatch(s,/__COURSE_(?:DONE|STATE)__|RVLAB_STATE|\.incbin|\.include/);const b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);}
 if(id==="timer-context-switch")assert.equal(c.timerActivity.state,"SPEC_REQUIRED");
});
