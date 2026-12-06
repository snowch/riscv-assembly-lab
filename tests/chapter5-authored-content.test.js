// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import * as C from "./fixtures/chapter5-cases.js";
const ids=["leaf-call","argument-return-convention","stack-frame","nested-call-repair","stack-arguments-recursion","c-assembly-interoperability","aggregate-layout-abi","stats-library"];
const content=name=>readFile(new URL("../content/chapter-5/"+name,import.meta.url),"utf8");
const config=async id=>JSON.parse(await content(id+".json"));
const rows=cases=>cases.map(row=>row.map(x=>Array.isArray(x)?x.join(", "):String(x)));
function complete(source){
 assert.match(source,/^\.option norvc$/m);assert.match(source,/^_start:$/m);assert.match(source,/^    ecall$/m);
 assert.doesNotMatch(source,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.include|\.incbin/);
}
for(const id of ids)test(id+" complete authored source(s) and visible draft(s)",async()=>{
 const c=await config(id);assert.equal(c.id,id);assert.equal(c.module,"chapter-5");assert.equal(c.kind,"program");assert.ok(c.observe.includes(c.result));assert.ok(c.before.length&&c.firstRun&&c.firstObservation&&c.explanation.length&&c.experiment.task);assert.equal(c.foldSource,true);
 if(c.projects){
  for(const p of Object.values(c.projects)){
   assert.ok(p.files.includes(p.entry));
   complete(await content(p.folder+"/"+p.entry));
   for(const f of p.files)assert.ok((await content(p.folder+"/"+f)).length);
   for(const map of [p.exerciseReplacements??{},p.referenceReplacements??{}])for(const [base,alt] of Object.entries(map)){assert.ok(p.files.includes(base));assert.ok((await content(p.folder+"/"+alt)).length);}
  }
 }else{
  complete(await content(id+".s"));
  for(const d of Object.values(c.chapterDrafts)){assert.ok(d.sourceFile&&d.task);complete(await content(d.sourceFile));if(d.cases)assert.ok(d.cases.every(row=>row.length===d.caseColumns.length));}
 }
 assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
});
test("all declared fresh case rows match technical fixture inputs and expected results",async()=>{
 const leaf=await config(ids[0]),sent=await config(ids[1]),nested=await config(ids[3]),rec=await config(ids[4]);
 assert.deepEqual(leaf.workedCases.rows,rows(C.leaf));assert.deepEqual(sent.chapterDrafts.sentinel.cases,rows(C.sentinel.map(([a,b,s])=>[a,b,s,99])));
 assert.deepEqual(nested.workedCases.rows,rows(C.nested));assert.deepEqual(rec.chapterDrafts.exercise.cases,rows(C.recursion.map(row=>[...row,0])));
 for(const [i,cases] of [[5,C.interop],[6,C.aggregate],[7,C.stats]])assert.deepEqual((await config(ids[i])).projectCases.rows,rows(cases));
});
test("preserve #45 approved leaf and nested source and #81 explicit project/repair boundaries",async()=>{
 assert.equal(await content("leaf-call.s"),await content("argument-return-convention.s"));
 const nested=await content("stack-frame.s");assert.equal(await content("nested-call-repair-reference.s"),nested);
 assert.equal(await content("nested-call-repair.s"),nested.replace("    sd ra, 8(sp)","    nop").replace("    sw ra, 8(sp)","    nop"));
 const rec=await content("stack-arguments-recursion.s");assert.match(rec,/sub s3,sp,s0\ninspect_result:/);
 const todo=await content("stats-library/stats.s"),refer=await content("stats-library/stats-reference.s");
 assert.match(todo,/# TODO/);assert.doesNotMatch(todo,/loop:/);assert.match(refer,/loop:/);
 const aggregate=await config("aggregate-layout-abi");assert.match(aggregate.integrationGate,/browser multi-file/);assert.deepEqual(aggregate.projects.a.files,["start.s","record.c","memset.s"]);assert.deepEqual(aggregate.projects.a.exportFiles,aggregate.projects.a.files);assert.match(aggregate.before.join(" "),/third file supplies/);assert.match(await content("aggregate-layout/memset.s"),/^\.option norvc\n# The board runtime[^\n]*\n\.ifndef LAB_PICO2\n\.text\n\.globl memset\nmemset:/);
});
