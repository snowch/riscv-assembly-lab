// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {pipeline,cache} from "./fixtures/chapter14-model-reference.js";
// For each actual loop instruction, these are distinct conceptual register dependencies.
const op=(dest,src,type="alu")=>({dest,src,type});
const loop=[op("t3",["t0"],"ld"),op("t2",["t2","t3"]),op("t0",["t0"]),op("t1",["t1"]),op(null,["t1"],"branch")];
const trace=n=>Array.from({length:n},()=>loop).flat();
const shape=r=>r.rows.map(x=>[x.if,x.id,x.ex,x.mem,x.wb]);
const row=(a,b,c,d,e,f,g)=>[[a,b],[c,d],e,f,g];
// Independently hand-derived dependency-only schedule; prior VII additive model applies
// a separate two-cycle penalty for each actual taken branch without overlap.
const handForward=[
 row(1,1,2,2,3,4,5),row(2,2,3,4,5,6,7),row(3,4,5,5,6,7,8),row(5,5,6,6,7,8,9),row(6,6,7,7,8,9,10),
 row(7,7,8,8,9,10,11),row(8,8,9,10,11,12,13),row(9,10,11,11,12,13,14),row(11,11,12,12,13,14,15),row(12,12,13,13,14,15,16),
 row(13,13,14,14,15,16,17),row(14,14,15,16,17,18,19),row(15,16,17,17,18,19,20),row(17,17,18,18,19,20,21),row(18,18,19,19,20,21,22)
];
const handNoForward=[
 row(1,1,2,2,3,4,5),row(2,2,3,5,6,7,8),row(3,5,6,6,7,8,9),row(6,6,7,7,8,9,10),row(7,7,8,10,11,12,13),
 row(8,10,11,11,12,13,14),row(11,11,12,14,15,16,17),row(12,14,15,15,16,17,18),row(15,15,16,16,17,18,19),row(16,16,17,19,20,21,22),
 row(17,19,20,20,21,22,23),row(20,20,21,23,24,25,26),row(21,23,24,24,25,26,27),row(24,24,25,25,26,27,28),row(25,25,26,28,29,30,31)
];
test("14.5 conceptual hand schedule agrees exactly with VII model, no measured timing",()=>{
 assert.deepEqual(shape(pipeline(trace(3),true)),handForward);
 assert.deepEqual(shape(pipeline(trace(3),false)),handNoForward);
 // 15 actual loop instructions as input, four fill/drain cycles; no cache-latency assumption.
 for(const n of [1,3,4]){
  const count=5*n,base=count+4,branch=2*(n-1);
  for(const [forwarding,raw] of [[true,n],[false,4*n]]){
   const p=pipeline(trace(n),forwarding);
   assert.equal(p.cycles,base+raw);assert.equal(p.stalls,raw);
   const additiveModelCycles=p.cycles+branch;
   assert.equal(additiveModelCycles,n===3?(forwarding?26:35):base+raw+branch);
   console.log("conceptual only",n,forwarding,{actualInstructionInput:count,base,raw,branch,additiveModelCycles});
  }
 }
});
test("14.5 conceptual normalized cache model, cold and stated alignment",()=>{
 for(const [offsets,ways,outcome] of [[[0,8,16],1,"MHH"],[[0,32,64],1,"MMM"],[[0,128,0],1,"MMM"],[[0,128,0],2,"MMH"],[[0],1,"M"],[[0,8,16,24],1,"MHHH"]]){
  const c=cache(offsets,{line:32,sets:4,ways});assert.equal(c.rows.map(x=>x.hit?"H":"M").join(""),outcome);
  assert.equal(c.misses,[...outcome].filter(x=>x==="M").length);
  assert.equal(c.fills,c.misses);assert.equal(c.writes,0);
 }
});
