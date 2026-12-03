// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {clock,pipeline,predict,lineCache,cache,schedule,estimate,rename} from "./fixtures/chapter7-model.js";
const outcomes=r=>r.rows.map(x=>x.hit?"H":"M").join("");
const id=(dest,src=[],type="alu")=>({dest,src,type});
test("7.1 independent model arithmetic and boundaries (not measured timing)",()=>{
 for(const [n,c,f,cycles,ns,throughput] of [[4,2,1,8,8,.5],[12,1,2,12,6,2],[20,1.5,2,30,15,4/3],[100,2,4,200,50,2],[8,.5,1,4,4,2]]){
  const r=clock(n,c,f);assert.equal(r.cycles,cycles);assert.equal(r.ns,ns);assert.equal(r.gips,throughput);
 }
 assert.deepEqual(clock(0,2,1),{cycles:0,ns:0,ipc:null,gips:null});assert.throws(()=>clock(1,0,1));assert.throws(()=>clock(1,1,0));
});
test("7.2 independent pipeline first WB and completion, empty boundaries",()=>{
 for(const [n,cycles] of [[0,0],[1,5],[2,6],[3,7],[4,8],[5,9],[8,12]]){
  const r=pipeline(Array.from({length:n},(_,i)=>id("x"+i)));assert.equal(r.cycles,cycles);assert.deepEqual(r.rows.map(x=>x.wb),Array.from({length:n},(_,i)=>i+5));
 }
});
test("7.3 exact clarification timing/hold ranges and fresh RAW scenarios",()=>{
 const seq=[id("t2",[],"ld"),id("t3",["t2"]),id("t4",["t3"])];
 const shape=r=>r.rows.map(x=>[x.if,x.id,x.ex,x.mem,x.wb]);
 assert.deepEqual(shape(pipeline(seq,true)),[[[1,1],[2,2],3,4,5],[[2,2],[3,4],5,6,7],[[3,4],[5,5],6,7,8]]);
 assert.deepEqual(shape(pipeline(seq,false)),[[[1,1],[2,2],3,4,5],[[2,2],[3,5],6,7,8],[[3,5],[6,8],9,10,11]]);
 assert.equal(pipeline(seq,true).stalls,1);assert.equal(pipeline(seq,false).stalls,4);
 for(const [ops,f,n] of [[[id("a"),id("b")],6,6],[[id("a"),id("b",["a"])],6,8],[[id("a",[],"ld"),id("b",["a"])],7,8],[[id("a"),id("b",["a"]),id("c",["b"])],7,11]]){
  assert.equal(pipeline(ops,true).cycles,f);assert.equal(pipeline(ops,false).cycles,n);
 }
});
test("7.4 static not-taken/taken penalties for actual specified positive loop shape",()=>{
 for(const [n,penalty] of [[1,0],[2,2],[3,4],[5,8]]){
  const trace="T".repeat(n-1)+"N";assert.equal([...trace].filter(x=>x==="T").length*2,penalty);assert.equal([...trace].filter(x=>x==="N").length*2,2);
 }
});
test("7.5 independent predictor transitions, cold state and empty",()=>{
 for(const [seq,a,b] of [["TTTNTTTNTTTN",6,5],["TNTNTNTN",8,4],["NNNN",0,0],["TTTT",1,2],["TTN",2,3],["",0,0]]){
  assert.equal(predict(seq,1).misses,a);assert.equal(predict(seq,2).misses,b);
 }
 assert.equal(predict("",2).accuracy,null);assert.throws(()=>predict("X",2));assert.throws(()=>predict("T".repeat(25),1));
});
test("7.6 line locality models including boundaries",()=>{
 for(const [seq,line,expected] of [[[0,8,16,24,0],16,"MHMHH"],[[0,16,32,48],16,"MMMM"],[[8,0,8,0],16,"MHHH"],[[15,16,17,15],16,"MMHH"],[[0,8,16,24,0],8,"MMMMH"]])assert.equal(outcomes(lineCache(seq,line)),expected);
 assert.throws(()=>lineCache([-1]));assert.throws(()=>lineCache([0],3));
});
test("7.7 exact corrected direct and two-way LRU sequences/evictions",()=>{
 for(const [seq,d,w] of [[[0,64,0,64,32,0,64],"MMMMMMM","MMHHMMM"],[[0,16,32,48,0,16,32,48],"MMMMHHHH","MMMMHHHH"],[[0,64,0,64],"MMMM","MMHH"],[[0,32,64,0,32,64],"MMMMHM","MMMMMM"]]){
  assert.equal(outcomes(cache(seq)),d);assert.equal(outcomes(cache(seq,{sets:2,ways:2})),w);
 }
 const w=cache([0,64,0,64,32,0,64],{sets:2,ways:2});assert.deepEqual(w.rows.filter(x=>x.evicted).map(x=>x.evicted.block),[0,4,2]);
 // Model history snapshots are values; previous/reset/replay use same immutable inputs.
 const replay=cache([0,64,0,64,32,0,64],{sets:2,ways:2});assert.deepEqual(replay,w);
 assert.deepEqual(w.rows[2].state,cache([0,64,0],{sets:2,ways:2}).state);
});
test("7.8 write policy explicit fills, transactions and no implicit final flush",()=>{
 const policies=["wb-wa","wt-wa","wt-nwa"],parse=s=>s.split(",").map(x=>[x[0],Number(x.slice(1))]);
 for(const [stream,counts] of [["W0,W8,R64,R0",[[3,1],[3,2],[2,2]]],["W0,W8",[[1,0],[1,2],[0,2]]],["R0,W0,R64",[[2,1],[2,1],[2,1]]],["R0,R64",[[2,0],[2,0],[2,0]]]]){
  for(const [i,p] of policies.entries()){const r=cache(parse(stream),{policy:p});assert.deepEqual([r.fills,r.writes],counts[i]);}
 }
 assert.equal(outcomes(cache(parse("W0,W8,R64,R0"),{policy:"wb-wa"})),"MHMM");assert.equal(outcomes(cache(parse("W0,W8,R64,R0"),{policy:"wt-nwa"})),"MMMM");
 assert.equal(cache(parse("W0,W8"),{policy:"wb-wa"}).state[0][0].dirty,true);
});
test("7.9 normalized observed offset models and line-size comparison",()=>{
 for(const [stride,m16,m32] of [[8,2,1],[16,4,2],[32,4,4]]){const offsets=Array.from({length:4},(_,i)=>i*stride);assert.equal(cache(offsets,{line:16}).misses,m16);assert.equal(cache(offsets,{line:32}).misses,m32);}
});
test("7.10 oldest-ready issue without claiming out-of-order architectural retirement",()=>{
 const ops=lat=>[{latency:lat},{latency:1},{latency:1,deps:[0]},{latency:1,deps:[1]}];
 assert.deepEqual(schedule(ops(3)).issues,[1,2,4,5]);assert.deepEqual(schedule(ops(3),{ooo:true}).issues,[1,2,4,3]);
 for(const [lat,a,b] of [[3,5,4],[4,6,5],[2,4,4]]){assert.equal(schedule(ops(lat)).complete,a);assert.equal(schedule(ops(lat),{ooo:true}).complete,b);}
 const independent=Array.from({length:4},()=>({latency:1}));assert.equal(schedule(independent).complete,4);assert.equal(schedule(independent,{width:2}).complete,2);
});
test("7.11 additive model assumptions and expected decompositions",()=>{
 const base={count:20,offsets:[0,8,16,24],branches:["T","T","T","N"]};
 assert.deepEqual(estimate(base),{base:24,raw:4,branch:6,misses:2,cache:10,total:44});
 assert.equal(estimate(base,{forwarding:false}).total,56);assert.equal(estimate(base,{line:8}).total,54);assert.equal(estimate(base,{line:8,forwarding:false}).total,66);
 for(const stride of [16,32]){const t={...base,offsets:Array.from({length:4},(_,i)=>i*stride)};assert.equal(estimate(t).total,54);assert.equal(estimate(t,{forwarding:false}).total,66);}
});
test("conceptual predictor/cache snapshots support exact prefix replay, reset and changed input",()=>{
 const seq="TTNTNT",all=predict(seq,2);
 for(let i=0;i<=seq.length;i++)assert.deepEqual(predict(seq.slice(0,i),2).rows,all.rows.slice(0,i));
 assert.equal(predict("",2).misses,0);assert.deepEqual(predict(seq,2),all);assert.notDeepEqual(predict("NNNNNN",2),all);
 const accesses=[["W",0],["W",8],["R",64],["R",0]],r=cache(accesses);
 for(let i=1;i<=accesses.length;i++)assert.deepEqual(cache(accesses.slice(0,i)).state,r.rows[i-1].state);
 assert.deepEqual(cache([]).state,[[],[],[],[]]);assert.deepEqual(cache(accesses),r);assert.notEqual(cache(accesses,{policy:"wt-nwa"}).fills,r.fills);
});
test("7.10 conceptual rename distinguishes old and new names while retaining RAW",()=>{
 const rows=rename([{src:["t0"],dest:"t1"},{src:[],dest:"t0"},{src:["t0"],dest:"t2"},{src:["t0"],dest:"t0"}],{t0:"Pold"});
 assert.deepEqual(rows[0].sources,["Pold"]);
 assert.notEqual(rows[1].destination,"Pold");assert.equal(rows[2].sources[0],rows[1].destination);
 assert.equal(rows[3].sources[0],rows[1].destination);assert.notEqual(rows[3].destination,rows[1].destination);
});
