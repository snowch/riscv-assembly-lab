// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import { decodeLoadStore, namedDataWindow, createLoadStoreTracker, loadStoreStartLine } from "../site/course/ldst-observation.js";
const row=(address,word,text)=>({address,bytes:Array.from({length:4},(_,i)=>((word >>> (8*i))&255).toString(16).padStart(2,"0")).join(" "),text});
const ld=(off=8,funct=3)=>row(0x10008,((off&4095)<<20)|(5<<15)|(funct<<12)|(6<<7)|3,"linked load");
const sd=(off=16)=>row(0x1000c,(((off&4095)>>>5)<<25)|(6<<20)|(5<<15)|(3<<12)|((off&31)<<7)|0x23,"linked store");
const A=0x11000, sourceBytes=[8,7,6,5,4,3,2,1,0x88,0x77,0x66,0x55,0x44,0x33,0x22,0x11,...Array(8).fill(0)];
const built=(rows=[ld(),sd()])=>({hasDataSymbol:true,data:A,dataSymbols:[{name:"lesson_data",address:A,end:A+24,bound:"section-end"}],segments:[{address:A,fileSize:24,memorySize:24,flags:6}],disassembly:rows});
const state=(bytes=sourceBytes,base=A,t1=0)=>({memory:{address:String(A),bytes:[...bytes]},registers:{t0:String(base),t1:String(t1)}});
const pause=(build,pc,number,stateValue,trace,other={})=>({context:{id:"load-store-eight-bytes"},source:"",activity:"explore",build,pc:String(pc),pauseId:number,state:stateValue,lastStep:trace,paused:true,stale:false,busy:false,badge:"Paused",...other});
const trace=(from,to)=>({from:String(from),to:String(to)});

test("linked binary width, direction, and signed offset only",()=>{
  assert.deepEqual(decodeLoadStore(ld(-8)),{operation:"LD",base:"t0",register:"t1",offset:-8});
  assert.deepEqual(decodeLoadStore(sd(-16)),{operation:"SD",base:"t0",register:"t1",offset:-16});
  assert.equal(decodeLoadStore(ld(8,2)),null);
  assert.equal(decodeLoadStore({text:"ld t1,8(t0)"}),null);
  assert.equal(loadStoreStartLine("foo:\n ld t1,-8(t0) # real\n sd t1,0(t0)"),2);
  assert.equal(loadStoreStartLine(" ld t1,0(t0)\n lw t2,0(t0)"),null);
  assert.equal(loadStoreStartLine(".ifndef LAB_PICO2\n ld t1,8(t0)\n sd t1,16(t0)\n.else\n lw t1,8(t0)\n lw t2,12(t0)\n.endif"),2);
  assert.equal(loadStoreStartLine(".ifndef LAB_PICO2\n lw t1,8(t0)\n lw t2,12(t0)\n.else\n ld t1,8(t0)\n.endif"),null);
});
test("symbol presence, exact address, and full verified range; unknown is never zero",()=>{
  const b=built();
  assert.deepEqual(namedDataWindow(b,state()).bytes,sourceBytes);
  assert.equal(namedDataWindow({...b,hasDataSymbol:false},state()),null);
  assert.equal(namedDataWindow({...b,dataSymbols:[{name:"lesson_data",address:A,end:A+16,bound:"next-label"}]},state()),null);
  assert.equal(namedDataWindow({...b,dataSymbols:[]},state()),null);
  assert.equal(namedDataWindow({...b,segments:[{address:A,fileSize:23,memorySize:48,flags:6}]},state()),null);
  assert.equal(namedDataWindow(b,{...state(),memory:{address:String(A+8),bytes:sourceBytes}}),null);
  const bytes=[...sourceBytes];bytes[8]=null;
  assert.equal(namedDataWindow(b,state(bytes)).bytes[8],null);
});
test("only consecutive actual trace yields completed LD/SD; zero store separate from changes",()=>{
  const b=built(),track=createLoadStoreTracker();
  const before=track(pause(b,0x10008,1,state()));
  assert.equal(before.current.address,BigInt(A+8));assert.equal(before.last,null);
  const loaded=track(pause(b,0x1000c,2,state(sourceBytes,A,0x1122334455667788n),trace(0x10008,0x1000c)));
  assert.equal(loaded.last.operation,"LD");assert.equal(loaded.last.afterValue,0x1122334455667788n);
  assert.equal(loaded.current.operation,"SD");
  const final=sourceBytes.slice(); final.splice(16,8,...sourceBytes.slice(8,16));
  const stored=track(pause(b,0x10010,3,state(final,A,0x1122334455667788n),trace(0x1000c,0x10010)));
  assert.equal(stored.last.operation,"SD");assert.deepEqual(stored.last.changes,Array(8).fill(true));
  assert.equal(track(pause(b,0x10010,3,state(final),null,{stale:true})),null);
  assert.equal(track(pause(b,0x1000c,4,state(),trace(0x10008,0x1000c))).last,null);
  const zero=Array(24).fill(0),t=createLoadStoreTracker();
  t(pause(b,0x1000c,1,state(zero)));
  const result=t(pause(b,0x10010,2,state(zero),trace(0x1000c,0x10010)));
  assert.equal(result.last.operation,"SD");assert.deepEqual(result.last.changes,Array(8).fill(false));
});
test("gapped trace, unsupported width, out-of-range and activity change cannot invent a completed step",()=>{
  const b=built([ld(-8),sd()]),track=createLoadStoreTracker();
  assert.equal(track(pause(b,0x10008,1,state(sourceBytes,A+16))).current.address,BigInt(A+8));
  assert.equal(track(pause(b,0x1000c,3,state(),trace(0x10008,0x1000c))).last,null);
  const unsupported=built([ld(8,2),sd()]);
  assert.equal(track(pause(unsupported,0x10008,1,state())).current,null);
  assert.equal(track(pause(built([ld(8)]),0x10008,1,state(sourceBytes,A+32))).current,null);
  assert.equal(track(pause(b,0x1000c,4,state(),trace(0x10008,0x1000c),{activity:"exercise"})).last,null);
});
