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

// Subsequent VII model-only implementation contracts. The independent authored
// oracle remains tests/fixtures/chapter7-model.js; no hardware timing inferred.
import {clockEstimate,hazardSchedule,hazardCycle,staticBranchEstimate,predictorSnapshot,
  lineLocalitySnapshot,writePolicySnapshot,observedStrideModel,issueSchedule,renameRegisters,
  integratedEstimate} from "../site/course/performance-model.js";
import {clock,predict,lineCache,schedule,estimate} from "./fixtures/chapter7-model.js";

test("7.1 production clock input arithmetic matches all independent fresh values",()=>{
  for (const [count,cpi,ghz] of [[4,2,1],[12,1,2],[20,1.5,2],[100,2,4],[8,.5,1],[0,2,1]])
    assert.deepEqual(clockEstimate(count,cpi,ghz),clock(count,cpi,ghz));
  for (const args of [[-1,2,1],[1,0,1],[1,1,0],[1,Infinity,1],[1,1,Infinity],[1.5,1,1]])
    assert.throws(()=>clockEstimate(...args));
});

test("7.3 production RAW stage cycles, buffered IF holds and stall cause agree with independent schedule",()=>{
  const op=(dest,src=[],type="alu")=>({dest,src,type});
  const worked=[op("t2",[],"ld"),op("t3",["t2","t1"]),op("t4",["t3","t1"])];
  const sequences=[worked,[op("a"),op("b")],[op("a"),op("b",["a"])],
    [op("a",[],"ld"),op("b",["a"])],[op("a"),op("b",["a"]),op("c",["b"])],[]];
  const names=["if","id","ex","mem","wb"];
  for(const ops of sequences)for(const forwarding of [true,false]){
    const expected=pipeline(ops,forwarding),actual=hazardSchedule(ops,forwarding);
    assert.equal(actual.total,expected.cycles);assert.equal(actual.stalls,expected.stalls);
    assert.deepEqual(actual.rows.map(row=>names.map(name=>row[name])),
      expected.rows.map(row=>names.map(name=>row[name])));
    for(let cycle=0;cycle<=actual.total;cycle++){
      const view=hazardCycle(ops,forwarding,cycle);
      assert.equal(view.completed,expected.rows.filter(row=>row.wb<=cycle).length);
      for(const stage of stages){
        const time=stage.toLowerCase();
        const index=expected.rows.findIndex(row=>Array.isArray(row[time])?
          cycle>=row[time][0]&&cycle<=row[time][1]:cycle===row[time]);
        assert.equal(view.stages[stage]?.instruction??null,index<0?null:index+1);
      }
    }
  }
  const stalled=hazardCycle(worked,true,3);
  assert.deepEqual(stalled.stages.ID.dependencies,[{register:"t2",from:0,usable:4}]);
  assert.equal(stalled.stages.ID.held,true);
  assert.equal(hazardCycle(worked,true,4).stages.IF.held,true);
  assert.equal(hazardSchedule(worked,true).total,8);assert.equal(hazardSchedule(worked,false).total,11);
  assert.throws(()=>hazardCycle(worked,true,9));assert.throws(()=>hazardSchedule(worked,1));
});

test("7.4 production static penalty is two model cycles per supplied genuine branch mismatch",()=>{
  for(const n of [1,2,3,4,5,6,8]){
    const outcomes="T".repeat(n-1)+"N";
    assert.deepEqual(staticBranchEstimate(outcomes,"N"),{branches:n,misses:n-1,penalty:2*(n-1)});
    assert.deepEqual(staticBranchEstimate(outcomes,"T"),{branches:n,misses:1,penalty:2});
  }
  assert.deepEqual(staticBranchEstimate("","N"),{branches:0,misses:0,penalty:0});
  assert.throws(()=>staticBranchEstimate("X","N"));assert.throws(()=>staticBranchEstimate("T","X"));
});

test("7.5 production predictors compare every cold prefix including actual prediction-before-outcome",()=>{
  for(const outcomes of ["TTTNTTTNTTTN","TNTNTNTN","NNNN","TTTT","TTN","","TTNTNT"])for(const bits of [1,2]){
    for(let step=0;step<=outcomes.length;step++){
      const expected=predict(outcomes.slice(0,step),bits),actual=predictorSnapshot(outcomes,bits,step);
      assert.equal(actual.misses,expected.misses);assert.equal(actual.accuracy,expected.accuracy);
      assert.deepEqual(actual.events.map(({before,...row})=>({previous:before,...row})),expected.rows);
      assert.deepEqual(actual.current,actual.events.at(-1)??null);
      assert.deepEqual(actual,predictorSnapshot(outcomes,bits,step));
    }
  }
  assert.throws(()=>predictorSnapshot("TX",1,0));assert.throws(()=>predictorSnapshot("T".repeat(25),1,1));
  assert.throws(()=>predictorSnapshot("T",3,1));assert.throws(()=>predictorSnapshot("T",2,2));
});

test("7.6 production locality compares all independent fresh and byte-boundary prefixes",()=>{
  for(const [addresses,line] of [[[0,8,16,24,0],16],[[0,16,32,48],16],[[8,0,8,0],16],
    [[15,16,17,15],16],[[0,8,16,24,0],8],[[0,8,16,24,0],32]]){
    for(let step=0;step<=addresses.length;step++){
      const expected=lineCache(addresses.slice(0,step),line),actual=lineLocalitySnapshot(addresses,line,step);
      assert.equal(actual.misses,expected.misses);assert.equal(actual.hits,step-expected.misses);
      assert.deepEqual(actual.events,expected.rows);assert.deepEqual(actual,lineLocalitySnapshot(addresses,line,step));
    }
  }
  assert.throws(()=>lineLocalitySnapshot([0,-1],16,1));assert.throws(()=>lineLocalitySnapshot([0],3,1));
});

test("7.8 production write policy exact prefix fills, dirty state, eviction and bypass, no final flush",()=>{
  for(const stream of ["W0,W8,R64,R0","W0,W8","R0,W0,R64","R0,R64"])
    for(const policy of ["wb-wa","wt-wa","wt-nwa"]){
      const accesses=stream.split(",").map(x=>[x[0],Number(x.slice(1))]);
      for(let step=0;step<=accesses.length;step++){
        const expected=cache(accesses.slice(0,step),{policy}),actual=writePolicySnapshot(accesses,policy,step);
        assert.equal(actual.fills,expected.fills);assert.equal(actual.writes,expected.writes);
        assert.equal(actual.misses,expected.misses);
        assert.deepEqual(actual.slots,expected.state.map(set=>set[0]??null));
        for(const [index,event] of actual.events.entries()){
          const row=expected.rows[index];
          assert.deepEqual(event.eviction,row.evicted);
          assert.deepEqual(event.resident,row.state[row.set][0]??null);
          for(const key of ["hit","bypassed","fills","writes"]) assert.equal(event[key],row[key]);
        }
        assert.deepEqual(actual,writePolicySnapshot(accesses,policy,step));
      }
    }
  assert.throws(()=>writePolicySnapshot([["W",7]],"wb-wa",1));
  assert.throws(()=>writePolicySnapshot([["W",8]],"unknown",1));
});

test("7.9 and 7.11 production model consumes explicit supported captured offsets and trace shape only",()=>{
  for(const stride of [8,16,32]){
    const offsets=[0,stride,2*stride,3*stride];
    for(const line of [16,32]){
      const expected=cache(offsets,{line}),actual=observedStrideModel(offsets,line);
      assert.equal(actual.misses,expected.misses);assert.equal(actual.hits,4-expected.misses);
      assert.deepEqual(actual.events,expected.rows.map(({address,block,set,hit})=>({address,block,set,hit})));
    }
    for(const forwarding of [true,false])for(const line of [8,16]){
      const actual=integratedEstimate({count:20,offsets,branches:"TTTN"},forwarding,line);
      assert.deepEqual(actual,estimate({count:20,offsets,branches:["T","T","T","N"]},{forwarding,line}));
    }
  }
  const offsets=[0,8,16,24];
  assert.deepEqual(integratedEstimate({count:20,offsets,branches:"TTTN"},true,16),
    {base:24,raw:4,branch:6,misses:2,cache:10,total:44});
  assert.throws(()=>integratedEstimate({count:19,offsets,branches:"TTTN"},true,16));
  assert.throws(()=>integratedEstimate({count:20,offsets,branches:"TTNT"},true,16));
  assert.throws(()=>observedStrideModel([0,8,16,25],16));
});

test("7.10 production issue model independent latency/width sequences and old/new rename mapping",()=>{
  const ops=latency=>[{latency,deps:[]},{latency:1,deps:[]},{latency:1,deps:[0]},{latency:1,deps:[1]}];
  const sequences=[ops(2),ops(3),ops(4),Array.from({length:4},()=>({latency:1,deps:[]})),[]];
  for(const operations of sequences)for(const outOfOrder of [false,true])for(const width of [1,2]){
    const expected=schedule(operations,{ooo:outOfOrder,width}),actual=issueSchedule(operations,outOfOrder,width);
    assert.equal(actual.complete,expected.complete);
    assert.deepEqual(actual.rows.map(row=>row.issue),expected.issues);
    assert.deepEqual(actual.rows.map(row=>row.complete),expected.done);
  }
  const renamed=renameRegisters([{src:["t0"],dest:"t1"},{src:[],dest:"t0"},
    {src:["t0"],dest:"t2"},{src:["t0"],dest:"t0"}]);
  assert.equal(renamed[0].sources[0],"Pold(t0)");
  assert.notEqual(renamed[1].destination,renamed[0].sources[0]);
  assert.equal(renamed[2].sources[0],renamed[1].destination);
  assert.equal(renamed[3].sources[0],renamed[1].destination);
  assert.notEqual(renamed[3].destination,renamed[1].destination);
  assert.throws(()=>issueSchedule([{latency:1,deps:[1]}],false));
});
