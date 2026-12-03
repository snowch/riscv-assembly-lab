// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {counterModel,modelOrders,signedWord} from "../site/course/shared-counter-model.js";
const lesson=JSON.parse(readFileSync(new URL("../content/chapter-10/two-harts-shared-word.json",import.meta.url)));
const u=n=>BigInt.asUintN(64,BigInt(n));
test("10.1 production direct-event model agrees with authored serial and interleaved expectations including fresh wrap",()=>{
 const label=e=>"H"+e[1]+" "+(e[0]==="R"?"read":"write");
 assert.deepEqual(modelOrders.map(o=>o.map(label).join(",")),lesson.model.orders);
 for(const [initial,lost] of lesson.cases){
  assert.deepEqual(modelOrders.map(o=>counterModel(initial,o).counter),[u(BigInt(initial)+2n),u(BigInt(initial)+2n),u(lost)]);
  const both=counterModel(initial,["R0","R1"]);assert.deepEqual(both.harts.map(h=>h.read),[u(initial),u(initial)]);
  assert.equal(both.counter,u(initial));assert.deepEqual(counterModel(initial,["R0","R1","W0"]).available,["W1"]);
 }
 assert.equal(signedWord(counterModel(-1).counter),"-1");
});
test("10.1 all six legal orders, single read/write per hart, history replay and Back/Reset",()=>{
 const legal=[
  ["R0","W0","R1","W1"],["R1","W1","R0","W0"],
  ["R0","R1","W0","W1"],["R0","R1","W1","W0"],["R1","R0","W0","W1"],["R1","R0","W1","W0"],
 ];
 for(const [initial] of lesson.cases)for(const [j,events] of legal.entries()){
  let history=[];
  for(const event of events){
   assert.ok(counterModel(initial,history).available.includes(event));history.push(event);
  }
  const done=counterModel(initial,history);assert.equal(done.complete,true);assert.equal(done.counter,u(BigInt(initial)+(j<2?2n:1n)));
  for(let i=3;i>=0;i--){history.pop();assert.deepEqual(counterModel(initial,history),counterModel(initial,events.slice(0,i)));}
  assert.deepEqual(counterModel(initial,history).available,["R0","R1"]);assert.equal(counterModel(initial,history).counter,u(initial));
 }
 for(const bad of [["W0"],["R0","R0"],["R0","W0","W0"],["R2"]])assert.throws(()=>counterModel(0,bad),RangeError);
});
