// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import { decodeCallStack,callStackStartLine,currentStackSlot,createCallStackTracker } from "../site/course/call-stack-observation.js";
const row=(address,w,text="linked")=>({address,text,bytes:Array.from({length:4},(_,i)=>((w>>>(8*i))&255).toString(16).padStart(2,"0")).join(" ")});
const jal=(address,offset)=>row(address,(((offset>>>20)&1)<<31)|(((offset>>>1)&1023)<<21)|(((offset>>>11)&1)<<20)|(((offset>>>12)&255)<<12)|(1<<7)|0x6f);
const ret=address=>row(address,0x00008067);
const spAdjust=(address,imm)=>row(address,((imm&4095)<<20)|(2<<15)|(2<<7)|0x13);
const save=address=>row(address,(1<<20)|(2<<15)|(3<<12)|(8<<7)|0x23);
const restore=address=>row(address,(8<<20)|(2<<15)|(3<<12)|(1<<7)|3);
const byteVector=value=>Array.from({length:8},(_,i)=>Number((BigInt(value)>>BigInt(i*8))&255n));
const state=(sp,ra,bytes=Array(8).fill(null))=>({registers:{sp:String(sp),ra:String(ra),a0:"12",a1:"5",t2:"12"},stack:{address:String(sp),bytes:[...Array(8).fill(null),...bytes,...Array(48).fill(null)]}});
const trace=(from,to)=>({from:String(from),to:String(to)});
const pause=(build,pc,n,stateValue,lastStep,other={})=>({context:{id:"stack-frame"},activity:"explore",build,pc:String(pc),pauseId:n,state:stateValue,lastStep,paused:true,busy:false,badge:"Paused",...other});
test("actual linked JAL, JALR, aligned frame operations; no arbitrary width or unlinked inference",()=>{
 assert.deepEqual(decodeCallStack(jal(0x100,20)),{kind:"call",offset:20});
 assert.deepEqual(decodeCallStack(jal(0x100,-20)),{kind:"call",offset:-20});
 assert.deepEqual(decodeCallStack(ret(0x120)),{kind:"return"});
 assert.deepEqual(decodeCallStack(spAdjust(0x120,-16)),{kind:"allocate",offset:-16});
 assert.deepEqual(decodeCallStack(spAdjust(0x120,16)),{kind:"release",offset:16});
 assert.deepEqual(decodeCallStack(save(0x124)),{kind:"save"});
 assert.deepEqual(decodeCallStack(restore(0x128)),{kind:"restore"});
 assert.equal(decodeCallStack(row(0,0x000080e7)),null);
 assert.equal(decodeCallStack({text:"ret"}),null);
});
test("fault breakpoint excludes caller NOPs, repaired source uses actual outer caller",()=>{
 const source="_start:\n nop\n jal ra, add_then_double\n nop\nadd_then_double:\n addi sp,sp,-16\n nop\n jal ra,add_pair\nafter_inner:\n";
 assert.equal(callStackStartLine(source,{id:"nested-call-repair"}),7);
 assert.equal(callStackStartLine(source.replace(" addi sp,sp,-16\n nop"," addi sp,sp,-16\n sd ra,8(sp)"),{id:"nested-call-repair"}),3);
 assert.equal(callStackStartLine("jal ra,add_pair\njal ra,add_pair",{id:"leaf-call"}),null);
});
test("real actual consecutive steps, prior frame saved bytes historical after deallocation",()=>{
 const C=0x100,S=0x1300,R=C+4,F=0x120,I=F+12;
 const build={symbols:[{name:"after_call",address:R},{name:"outer",address:F},{name:"after_inner",address:I}],disassembly:[jal(C,F-C),spAdjust(F,-16),save(F+4),jal(F+8,0x140-(F+8)),ret(0x140),restore(I),spAdjust(I+4,16),ret(I+8)]};
 const run=createCallStackTracker("stack-frame");
 const first=run(pause(build,C,1,state(S,0)));assert.equal(first.frame,null);
 const called=run(pause(build,F,2,state(S,R),trace(C,F)));assert.equal(called.last.ra,BigInt(R));assert.equal(called.last.to,BigInt(F));
 const allocated=run(pause(build,F+4,3,state(S-16,R),trace(F,F+4)));assert.equal(allocated.frame.base,BigInt(S-16));
 const saved=run(pause(build,F+8,4,state(S-16,R,byteVector(R)),trace(F+4,F+8)));
 assert.equal(saved.last.kind,"save");assert.equal(saved.saved.address,BigInt(S-8));assert.equal(saved.last.savedValue,BigInt(R));
 const reinspection=run(pause(build,F+8,4,state(S-16,R,byteVector(R)),null));assert.equal(reinspection.saved.pauseId,4);
 const inner=run(pause(build,0x140,5,state(S-16,I,byteVector(R)),trace(F+8,0x140)));assert.equal(inner.last.ra,BigInt(I));assert.equal(inner.saved.address,BigInt(S-8));
 const back=run(pause(build,I,6,state(S-16,I,byteVector(R)),trace(0x140,I)));assert.equal(back.last.to,BigInt(I));
 const restored=run(pause(build,I+4,7,state(S-16,R,byteVector(R)),trace(I,I+4)));assert.equal(restored.last.ra,BigInt(R));
 const release=run(pause(build,I+8,8,state(S,R),trace(I+4,I+8)));assert.equal(release.frame,null);assert.equal(release.saved.address,BigInt(S-8));assert.equal(release.slot.address,BigInt(S+8));
 const returned=run(pause(build,R,9,state(S,R),trace(I+8,R)));assert.equal(returned.last.to,BigInt(R));
 assert.equal(run(pause(build,R,9,state(S,R),null,{stale:true})),null);
 assert.equal(run(pause(build,R,10,state(S,R),null)).saved,null);
});
test("unknown bytes never zero; missing or gapped pause cannot invent frame, save or return",()=>{
 const b={symbols:[],disassembly:[spAdjust(0x100,-16),save(0x104)]};
 const run=createCallStackTracker("stack-frame");
 assert.equal(currentStackSlot(state(0x1000,1)).bytes[0],null);
 assert.equal(currentStackSlot({...state(0x1000,1),stack:{address:"0",bytes:Array(64).fill(0)}}),null);
 run(pause(b,0x100,1,state(0x1000,1)));
 const after=run(pause(b,0x104,3,state(0xff0,1),trace(0x100,0x104)));
 assert.equal(after.frame,null);assert.equal(after.last,null);
 assert.equal(run(pause(b,0x108,4,state(0xff0,1),trace(0x104,0x108),{activity:"reference"})).saved,null);
});
