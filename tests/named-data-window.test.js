// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import {linkedDataWindows,boundedDataWindow,windowEvidence} from "../site/course/named-data-window.js";
const A=0x11000;
const s=(name,value,size=0,info=0,section=1)=>({name,value,size,info,section});
const elf=(symbols,section={index:1,type:1,flags:3,address:A,size:64})=>({sections:[{},section],tables:new Map([[2,symbols]])});
const build=(dataSymbols,segments=[{address:A,flags:6,fileSize:64}])=>({dataSymbols,segments});
test("current neighboring labels cap unsized window; shorter array never includes neighboring guard",()=>{
  const data=elf([s("guard_left",A),s("array",A+8),s("guard_right",A+40),s("count",A+48)]);
  const windows=linkedDataWindows(data,["guard_left","array","guard_right","count"]);
  const b=build(windows);
  assert.deepEqual(boundedDataWindow(b,"array",40),{address:BigInt(A+8),length:32,bound:"next-label",extent:32});
  assert.match(windowEvidence(boundedDataWindow(b,"array",40)),/object size not declared/);
  assert.equal(boundedDataWindow(b,"guard_right",8).length,8);
  assert.equal(boundedDataWindow(b,"count",8).length,8);
});
test("relocated and explicit-size object may have a shorter extent than its neighboring label",()=>{
  const data=elf([s("array",A+16,24,1),s("other",A+48),s("last",A+56)]);
  const b=build(linkedDataWindows(data,["array","last"]));
  assert.deepEqual(boundedDataWindow(b,"array",40),{address:BigInt(A+16),length:24,bound:"object-size",extent:24});
  assert.match(windowEvidence(boundedDataWindow(b,"array",8)),/partial/);
  assert.deepEqual(boundedDataWindow(b,"last",12),{address:BigInt(A+56),length:8,bound:"section-end",extent:8});
  assert.equal(boundedDataWindow(build(b.dataSymbols,[{address:A,flags:6,fileSize:36}]),"array",40),null);
});
test("ambiguous names, aliases, overlapping typed objects, invalid sections and missing bounds withhold attribution",()=>{
  for(const symbols of [
    [s("array",A),s("array",A+8)],
    [s("array",A),s("alias",A)],
    [s("preceding",A,20,1),s("array",A+8)],
    [s("array",A,32,1),s("neighbor",A+8)],
    [s("array",A+64)],
  ]) assert.deepEqual(linkedDataWindows(elf(symbols),["array"]),[]);
  assert.deepEqual(linkedDataWindows(elf([s("array",A)],{index:1,type:8,flags:3,address:A,size:64}),["array"]),[]);
  assert.deepEqual(linkedDataWindows(elf([s("array",A)],{index:1,type:1,flags:6,address:A,size:64}),["array"]),[]);
  assert.equal(boundedDataWindow(build([{name:"array",address:A}]),"array",40),null);
  // A mapping marker or anonymous section symbol is not a named data peer.
  assert.equal(linkedDataWindows(elf([s("array",A),s("$d",A),s("",A,0,3)]),["array"])[0].end,A+64);
});
