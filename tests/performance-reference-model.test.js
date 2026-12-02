// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import { pipelineSnapshot, pipelineCounts, stages, cacheSnapshot, cacheStreams } from "../site/course/performance-model.js";
import { pipeline, cache } from "./fixtures/chapter7-model.js";

test("local pipeline model agrees with independent per-instruction schedule at every cycle", () => {
  for (const count of pipelineCounts) {
    const expected = pipeline(Array.from({length:count}, () => ({type:"alu"})));
    const times = ["if","id","ex","mem","wb"];
    for (let cycle=0; cycle<=expected.cycles; cycle++) {
      const actual = pipelineSnapshot(count,cycle);
      assert.equal(actual.total,expected.cycles);
      assert.equal(actual.completed,expected.rows.filter(row=>row.wb<=cycle).length);
      for (let i=0;i<stages.length;i++) {
        const occupant = expected.rows.findIndex(row=>{
          const time=row[times[i]];
          return Array.isArray(time)?time[0]<=cycle && time[1]>=cycle:time===cycle;
        });
        assert.equal(actual.stages[stages[i]],occupant<0?null:occupant+1);
      }
    }
  }
  assert.throws(()=>pipelineSnapshot(0,1)); assert.throws(()=>pipelineSnapshot(3,8));
});
test("cache snapshots agree with independent LRU fixture at every prefix, both configurations", () => {
  const sequences=[...Object.values(cacheStreams),[0,16,32,48,0,16,32,48],[0,64,0,64]];
  for (const sequence of sequences) for (const config of ["direct","two-way"]) {
    const ways=config==="direct"?1:2, sets=4/ways;
    for(let step=0;step<=sequence.length;step++) {
      const expected=cache(sequence.slice(0,step),{ways,sets}), snapshot=cacheSnapshot(sequence,config,step);
      assert.equal(snapshot.misses,expected.misses); assert.equal(snapshot.hits,step-expected.misses);
      assert.deepEqual(snapshot.sets,expected.state.map(set=>set.map(({block,tag})=>({block,tag}))));
      if (step) {
        const row=expected.rows.at(-1), current=snapshot.current;
        for(const key of ["address","block","set","tag","hit"]) assert.equal(current[key],row[key]);
        assert.deepEqual(current.eviction,row.evicted?{block:row.evicted.block,tag:row.evicted.tag}:null);
        assert.deepEqual(current.tags,row.state[row.set].map(entry=>entry.tag));
      } else assert.equal(snapshot.current,null);
    }
  }
  assert.throws(()=>cacheSnapshot([0],"two-way",2)); assert.throws(()=>cacheSnapshot([-1],"direct",1));
});
