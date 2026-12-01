// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {readFile} from "node:fs/promises";import {test} from "node:test";import {build} from "../tools/course-runner.js";import {readElf} from "../site/course/elf.js";
const ids=["read-binary32","precision-binary64-rounding","fp-load-store","fp-arithmetic-rounding","hard-float-call","numerical-calibration"],file=n=>readFile(new URL("../content/chapter-8/"+n,import.meta.url),"utf8");
for(const [i,id] of ids.entries())test(id+" authored exact source/model distinction and explicit machine gate",async()=>{
 const c=JSON.parse(await file(id+".json"));assert.equal(c.id,id);assert.equal(c.module,"chapter-8");assert.ok(c.before.length&&c.experiment.task);assert.ok(c.referenceVersions.some(r=>r.title==="IEEE 754-2019"));
 if(i<2){assert.equal(c.kind,"conceptual-model");assert.match(c.integrationGate,/No Run/);await assert.rejects(file(id+".s"),{code:"ENOENT"});return;}
 assert.equal(c.kind,"program");assert.ok(c.foldSource&&c.observe.includes(c.result));assert.match(c.integrationGate,/BLOCKED/);assert.match(c.integrationGate,/#84/);
 for(const name of [id+".s",...Object.values(c.chapterDrafts).map(d=>d.sourceFile)]){
  const source=await file(name);if(name.endsWith("-blank.s")){assert.equal(source,"");continue;}
  assert.match(source,/^\.option norvc\n/);assert.match(source,/^_start:$/m);assert.match(source,/^inspect_result:$/m);assert.match(source,/^    ecall$/m);assert.doesNotMatch(source,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.incbin|\.include/);
  const b=await build(source,{kind:"program",language:"asm"});assert.equal(b.program,source);assert.equal(readElf(b.elf).view.getUint32(48,true)&6,4);
  // Assembly and actual ELF flag only — no pinned FP runtime activation.
 }
 assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
 if(id==="hard-float-call"){assert.equal(c.contextActivity.state,"SPEC_REQUIRED");assert.equal(c.contextActivity.sourceFile,null);}
});
