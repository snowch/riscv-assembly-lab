// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";
// Pure explanatory models, never host interleaving presented as real execution.
const u=x=>BigInt.asUintN(64,BigInt(x));
function conceptualCounter(initial,events){let counter=u(initial);const read=[null,null];const rows=[];
 for(const event of events){const [kind,h]=event;if(kind==="R")read[h]=counter;else{assert.notEqual(read[h],null);counter=u(read[h]+1n);}rows.push({counter,read:[...read]});}return rows;}
test("10.1 conceptual serial and lost-update sequences, signed/wrap and reset/back",()=>{
 const shared=[["R",0],["R",1],["W",0],["W",1]],serial=[["R",0],["W",0],["R",1],["W",1]],other=[["R",1],["W",1],["R",0],["W",0]];
 for(const [initial,lost] of [[0,1],[7,8],[-1,0]]){const a=conceptualCounter(initial,shared);assert.equal(a.at(-1).counter,u(lost));assert.equal(conceptualCounter(initial,serial).at(-1).counter,u(BigInt(initial)+2n));assert.equal(conceptualCounter(initial,other).at(-1).counter,u(BigInt(initial)+2n));assert.deepEqual(conceptualCounter(initial,shared.slice(0,2)),a.slice(0,2));}
});
test("10.2–10.4 expected modular accounting, not actual atomic behavior",()=>{
 for(const [n,initial,expected] of [[0,0,0],[1,0,2],[5,0,10],[17,0,34],[3,7,13],[1,-1,1]])assert.equal(u(BigInt(initial)+2n*BigInt(n)),u(expected));
 assert.equal(u(2n*5n*3n),30n);
});
function message(data,ordered){return [["flag0",null],["flag1",data],...(!ordered?[["flag1",0]]:[])];}
test("10.5 explicitly simplified message-passing allowed sets, fresh values",()=>{
 for(const data of [42,-7,99]){assert.deepEqual(message(data,false),[["flag0",null],["flag1",data],["flag1",0]]);assert.deepEqual(message(data,true),[["flag0",null],["flag1",data]]);}
});
function coherent(reads){return reads.every((x,i)=>i===0||x>=reads[i-1]);}
test("10.6 simplified per-location coherence, no imposed cross-address ordering",()=>{
 assert.equal(coherent([0,1,2]),true);assert.equal(coherent([2,1]),false);assert.equal(coherent([2,2]),true);
 const localXFirst=["X=1","Y=0"],localYFirst=["Y=1","X=0"];assert.notDeepEqual(localXFirst,localYFirst);
});
