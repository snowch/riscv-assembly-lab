// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import {decodeMemoryAccess,namedMemoryRegions,memoryAccessAt,createMemoryTracker} from "../site/course/chapter4-observation.js";
const row=(address,word)=>({address,bytes:Array.from({length:4},(_,i)=>((word>>>(8*i))&255).toString(16).padStart(2,"0")).join(" ")});
const load=(f,off=0)=>row(0x10000,((off&4095)<<20)|(5<<15)|(f<<12)|(6<<7)|3);
const store=(f,off=0)=>row(0x10004,(((off&4095)>>>5)<<25)|(6<<20)|(5<<15)|(f<<12)|((off&31)<<7)|0x23);
const A=0x11000, bytes=[128,255,1,128,0,0,0,0];
const build={dataSymbols:[{name:"data",address:A,end:A+8,bound:"section-end"}],segments:[{flags:6,address:A,fileSize:8}],disassembly:[load(0),store(1,2)]};
const state=(value=0,observed=bytes)=>({registers:{t0:String(A),t1:String(value)},memory:{address:String(A),bytes:observed}});
const view=(pc,pauseId,s,lastStep,extra={})=>({context:{id:"example"},activity:"explore",build,pc,pauseId,state:s,lastStep,paused:true,badge:"Paused",...extra});
test("linked instruction width and signed immediate, independent of source spelling",()=>{
  for(const [f,operation,width] of [[0,"LB",1],[1,"LH",2],[2,"LW",4],[3,"LD",8],[4,"LBU",1],[5,"LHU",2],[6,"LWU",4]]) assert.deepEqual(decodeMemoryAccess(load(f,-1)),{operation,width,load:true,base:"t0",register:"t1",offset:-1});
  for(const [f,operation,width] of [[0,"SB",1],[1,"SH",2],[2,"SW",4],[3,"SD",8]])assert.deepEqual(decodeMemoryAccess(store(f,-8)),{operation,width,load:false,base:"t0",register:"t1",offset:-8});
  assert.equal(decodeMemoryAccess(load(7)),null);
  assert.equal(decodeMemoryAccess({text:"ld t1,0(t0)"}),null);
});
test("named data requires actual linked symbol and exact captured file-backed bytes",()=>{
  const names=[{name:"data",length:8},{name:"missing",length:8}];
  assert.deepEqual(namedMemoryRegions(build,state(),names),[{...names[0],address:BigInt(A),bound:"section-end",extent:8,bytes},{...names[1],address:null,bytes:null}]);
  assert.equal(namedMemoryRegions(build,state(0,[128]),names)[0].bytes,null);
  assert.equal(namedMemoryRegions({...build,segments:[{flags:4,address:A,fileSize:8}]},state(),names)[0].address,null);
  assert.equal(namedMemoryRegions(build,state(0,[null,...bytes.slice(1)]),names)[0].bytes[0],null);
  assert.equal(memoryAccessAt(load(3),state()).address,BigInt(A));
  const edited={...build,dataSymbols:[{name:"data",address:A,end:A+4,bound:"next-label"}]};
  const [observed]=namedMemoryRegions(edited,state(),names);
  assert.equal(observed.length,4);assert.deepEqual(observed.bytes,bytes.slice(0,4));
});
test("consecutive observed step distinguishes loads, stores, unchanged bytes and stale data",()=>{
  const track=createMemoryTracker("example");
  assert.equal(track(view(0x10000,1,state())).last,null);
  const l=track(view(0x10004,2,state(-128),{from:0x10000,to:0x10004}));
  assert.equal(l.last.operation,"LB");assert.equal(l.last.afterValue,BigInt.asUintN(64,-128n));
  const changed=bytes.slice();changed[2]=128;changed[3]=255;
  const s=track(view(0x10008,3,state(-128,changed),{from:0x10004,to:0x10008}));
  assert.equal(s.last.operation,"SH");assert.deepEqual(s.last.after,[128,255]);assert.deepEqual(s.last.changes,[true,true]);
  assert.equal(track(view(0x10008,3,state(),null,{stale:true})),null);
  assert.equal(track(view(0x10004,4,state(),{from:0x10000,to:0x10004})).last,null);
});

test("only a contiguous actual branch-to-result path can establish observed load count",()=>{
  const track=createMemoryTracker("example");
  const guarded={...build,disassembly:[{address:0x10000,bytes:"63 00 00 00"},row(0x10004,load(3).bytes.split(" ").reduce((v,b,i)=>v|(parseInt(b,16)<<(i*8)),0))]};
  const before=view(0x10000,1,state(),null,{build:guarded});
  assert.equal(track(before).pathStart,0x10000n);
  const after=track(view(0x10008,2,state(),{from:0x10000,to:0x10008},{build:guarded}));
  assert.equal(after.path.length,1);assert.equal(after.pathStart,0x10000n);assert.equal(after.path.filter(s=>s.access?.load).length,0);
  const gap=track(view(0x1000c,4,state(),null,{build:guarded}));
  assert.deepEqual(gap.path,[]);assert.equal(gap.pathStart,0x1000cn);
});

test("manual shift counts need actual consecutive linked steps and clear on stale/gap",async()=>{
  const {createObjectiveShiftTrace}=await import("../site/course/objective-followup.js");
  const track=createObjectiveShiftTrace(),traceBuild={disassembly:[{address:0x10000,text:"srli t0,t0,0x1"},{address:0x10004,text:"j 10000"}]};
  const initial=view(0x10000,1,state(),null,{build:traceBuild});
  assert.equal(track(initial,true),null);
  assert.deepEqual(track(view(0x10004,2,state(),{from:0x10000,to:0x10004},{build:traceBuild}),true),{count:1,steps:1});
  assert.deepEqual(track(view(0x10000,3,state(),{from:0x10004,to:0x10000},{build:traceBuild}),true),{count:1,steps:2});
  assert.equal(track(view(0x10004,5,state(),null,{build:traceBuild}),true),null);
  assert.equal(track({...initial,stale:true},true),null);
});
