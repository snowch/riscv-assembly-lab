// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import * as cases from "./fixtures/chapter4-cases.js";
const names=["addresses-and-values","load-store-eight-bytes","memory-widths-and-endian","alignment-and-target-behavior","array-indexing","pointer-reversal","bounded-strings","record-layout","array-string-library"];
const file=name=>readFile(new URL("../content/chapter-4/"+name,import.meta.url),"utf8");
const config=async name=>JSON.parse(await file(name+".json"));
const strings=rows=>rows.map(row=>row.map(x=>Array.isArray(x)?x.join(", "):String(x)));
for(const id of names)test(id+" authored complete source and independent drafts",async()=>{
 const c=await config(id),src=await file(id+".s");
 assert.equal(c.id,id);assert.equal(c.module,"chapter-4");assert.equal(c.kind,"program");assert.equal(c.language,"asm");assert.ok(c.foldSource);
 assert.ok(c.observe.includes(c.result));assert.ok(c.before.length&&c.firstRun&&c.firstObservation&&c.explanation.length&&c.experiment.task);
 const sources=[src];
 for(const d of Object.values(c.chapterDrafts)){
  assert.ok(d.sourceFile&&d.task);
  sources.push(await file(d.sourceFile));
  if(d.cases)assert.ok(d.cases.every(row=>row.length===d.caseColumns.length));
 }
 for(const s of sources){
  assert.match(s,/^\.option norvc\n/);assert.match(s,/^_start:$/m);assert.match(s,/^    ecall$/m);
  assert.doesNotMatch(s,/__COURSE_(?:DONE|STATE)__|RVLAB_STATE|\.incbin|\.include/);
  if(id!=="load-store-eight-bytes")assert.match(s,/^inspect_result:$/m);
 }
 assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
});
test("authored 4.5–4.9 fresh case tables match actual tested inputs",async()=>{
 for(const [id,rows] of [["array-indexing",cases.arrays.map(([a,n,sum,min,max])=>[a,n,sum,n?min:"absent",n?max:"absent"])],["pointer-reversal",cases.reversals],["bounded-strings",cases.strings],["record-layout",cases.records]])assert.deepEqual((await config(id)).chapterDrafts.exercise.cases,strings(rows));
 const c=await config("array-string-library");assert.deepEqual(c.workedCases.rows,strings(cases.libraries));
 const starter=await file("array-string-library.s"),reference=await file("array-string-library-reference.s");
 assert.equal(starter.split("sum_array:\n")[0],reference.split("sum_array:\n")[0]);assert.equal((starter.match(/TODO/g)||[]).length,2);assert.doesNotMatch(starter,/sum_loop:|copy_loop:/);
});

test("4.4 relocation preserves mandatory XI objective and no active guard draft",async()=>{
 const c=await config("alignment-and-target-behavior");
 assert.equal(c.chapterDrafts.guard,undefined);
 assert.deepEqual(Object.keys(c.chapterDrafts).sort(),["exercise","target"]);
 assert.equal(c.relocatedActivity.requiredUnit,"11.7");assert.equal(c.relocatedActivity.issue,104);
 assert.equal(c.relocatedActivity.sourceFile,"alignment-and-target-behavior-guard.s");
 assert.ok((await file(c.relocatedActivity.sourceFile)).length>0);
 assert.match(c.afterActivities.join(" "),/Alignment, object bounds and accessibility are different checks/);
 assert.match(c.afterActivities.join(" "),/A\+24 = aligned but outside this object, accessibility unknown/);
});
