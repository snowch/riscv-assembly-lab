// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {clock,cache,predict,estimate} from "./fixtures/chapter7-model.js";
const ids=["clock-latency-throughput","five-stage-pipeline","data-hazards-forwarding","control-hazards-flush","branch-prediction-model","memory-hierarchy-locality","cache-mapping-lru","cache-write-policies","sequential-strided-arrays","superscalar-renaming-ooo","integrated-performance-comparison"];
const modelOnly=new Set(ids.slice(4,8)),content=name=>readFile(new URL("../content/chapter-7/"+name,import.meta.url),"utf8");
const config=async id=>JSON.parse(await content(id+".json"));
for(const id of ids)test(id+" distinct actual/model contract and complete source where executable",async()=>{
 const c=await config(id);assert.equal(c.id,id);assert.equal(c.module,"chapter-7");assert.equal(c.model.title,"Conceptual model — not measured CPU timing");assert.ok(c.before.length&&c.model.assumptions.length&&c.experiment.task);
 if(modelOnly.has(id)){assert.equal(c.kind,"conceptual-model");assert.equal(c.actualExecution,undefined);await assert.rejects(content(id+".s"),{code:"ENOENT"});}
 else{
  assert.equal(c.kind,"program");assert.equal(c.actualExecution.title,"Actual execution");assert.ok(c.actualExecution.firstRun&&c.firstObservation&&c.observe.includes(c.result));assert.ok(c.foldSource);
  const s=await content(id+".s");assert.match(s,/^\.option norvc\n/);assert.match(s,/^_start:$/m);assert.match(s,/^inspect_result:$/m);assert.match(s,/^    ecall$/m);assert.doesNotMatch(s,/__COURSE_(?:DONE|STATE)__|RVLAB_STATE|\.include|\.incbin/);
 }
 assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
 if(c.model.cases&&c.model.caseColumns)assert.ok(c.model.cases.every(r=>r.length===c.model.caseColumns.length));
});
test("authored key corrected calculations and exact independent source",async()=>{
 const pipeline=(await config(ids[2])).model.worked;assert.deepEqual(pipeline.cycles,[8,11]);assert.deepEqual(pipeline.forwarding[2],["3–4 held","5",6,7,8]);
 const conflict=(await config("cache-mapping-lru")).model.cases.at(-1);assert.equal(conflict[1],"MMMMHM");assert.equal(cache(conflict[0]).misses,5);
 const pred=(await config("branch-prediction-model")).model.worked;assert.deepEqual([predict(pred.outcomes,1).misses,predict(pred.outcomes,2).misses],pred.misses);
 const ref=await content("integrated-performance-comparison-reference.s");assert.equal(ref,await content("sequential-strided-arrays.s"));
 assert.equal((await content("integrated-performance-comparison.s")).replace("sub t2,t2,t3","add t2,t2,t3"),ref);
 const estimateSpec=(await config(ids[10])).model.worked,trace={count:20,offsets:estimateSpec.offsets,branches:[...estimateSpec.branches]};assert.equal(estimate(trace).total,estimateSpec.line16Total[0]);
});
