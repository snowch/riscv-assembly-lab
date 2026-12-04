// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createTlbTimeline} from "../content/chapter-11/tlb-model.js";
import {tlbScenarios,tlbActionLabel} from "../site/course/tlb-reference.js";
const config=JSON.parse(readFileSync(new URL("../content/chapter-11/tlb-sfence.json",import.meta.url))).model;
const scenarios=tlbScenarios(config);
const run=index=>{
 const scenario=scenarios[index],timeline=createTlbTimeline(config.mappings,scenario.actions);
 return {timeline,states:scenario.actions.map(()=>timeline.step())};
};
const words=state=>state.cache.map(e=>[Number(e.vpn),e.asid,Number(e.ppn)]);
test("11.8 UI scenarios use the accepted mapped timeline, including authored worked positive examples",()=>{
 assert.deepEqual(scenarios[0].actions,config.actions);
 const {timeline,states}=run(0);
 assert.deepEqual(states.flatMap(s=>s.lastAccess?[s.lastAccess.pa]:[]),[0xabc567n,0xabc568n,0xabc568n,0xdef568n]);
 assert.deepEqual([timeline.snapshot().hits,timeline.snapshot().misses],[2,2]);
 assert.deepEqual(words(timeline.back()),[]);
 assert.deepEqual(words(timeline.back()),[[0x41234,0,0xabc]]);
 timeline.back();timeline.back();assert.equal(timeline.snapshot().mappings[0].ppn,0xabcn);
 assert.deepEqual(words(timeline.reset()),[]);
});
test("11.8 UI fixed selector scenarios and LRU use only authored ordinary mapped pages",()=>{
 for(const scenario of scenarios)for(const action of scenario.actions){
  assert.ok(tlbActionLabel(action));
  if(action.type==="read")assert.ok(config.mappings.some(m=>BigInt(m.vpn)===(BigInt(action.va)>>12n)&&m.asid===action.asid));
  else if(action.type==="edit")assert.ok(config.actions.includes(action));
 }
 assert.deepEqual(words(run(1).states[2]),[[0x41234,1,0x123]]);
 assert.deepEqual(words(run(2).states[2]),[]);
 assert.deepEqual(words(run(3).states[2]),[[0x41235,0,0x456]]);
 assert.deepEqual(words(run(4).states[2]),[[0x41234,1,0x123]]);
 assert.deepEqual(words(run(5).states[2]),[]);
 const {timeline,states}=run(6);
 assert.deepEqual(words(states[2]),[[0x41234,1,0x123],[0x41234,0,0xabc]]);
 assert.deepEqual(words(states[3]),[[0x41234,0,0xabc],[0x41235,0,0x456]]);
 timeline.back();assert.deepEqual(timeline.back(),states[2]);
 assert.deepEqual(timeline.step(),states[3]);
});
