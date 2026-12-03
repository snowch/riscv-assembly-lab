// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import {linkedEcallWrite,sampleEcallWrite,currentEcallWrite} from "../site/course/ecall-write-observation.js";
const lesson={id:"ecall-write",kind:"program",language:"asm",ecallWriteReference:true};
const raw=new ArrayBuffer(64),view=new DataView(raw);view.setUint32(16,0x73,true);
const elf={view,tables:new Map([[1,[{name:"call_write",value:0x10010,section:1},{name:"after_write",value:0x10014,section:1},{name:"inspect_result",value:0x10018,section:1}]]]),sections:[null,{address:0x10000,offset:0,size:64,flags:6,type:1}]};
const identity={source:"a".repeat(64),elf:"b".repeat(64)},binding=linkedEcallWrite(lesson,elf);
test("ordinary 11.3 linked actual four-byte ECALL and exact distinct checkpoints",()=>{
 assert.deepEqual(binding,{call:0x10010,after:0x10014,result:0x10018});
 assert.equal(linkedEcallWrite({...lesson,ecallWriteReference:false},elf),null);
});
test("ordinary user write observations distinguish actual pre-call arguments, step return and saved result",()=>{
 const args={a0:"0x1",a1:"0x30000",a2:"0x3",a7:"0x10",s0:"0x0"},returned={...args,a0:"0x3"};
 const sample=(pc,registers,trace,pauseId)=>sampleEcallWrite({lesson,binding,pc,registers,trace,identity,pauseId,runRevision:1});
 const before=sample(0x10010n,args,null,1);assert.deepEqual(before.args,{a0:args.a0,a1:args.a1,a2:args.a2,a7:args.a7});assert.equal(before.returned,undefined);
 const after=sample(0x10014n,returned,{from:"0x10010",to:"0x10014",syscall:"0x10"},2);
 assert.equal(after.returned,"0x3");assert.equal(after.steppedWrite,true);assert.equal(after.saved,undefined);
 const result=sample(0x10018n,{...returned,s0:"0x3"},null,3);assert.equal(result.saved,"0x3");assert.equal(result.steppedWrite,undefined);
 const v={state:{ecallWrite:result,registers:{...returned,s0:"0x3"}},build:{ecallWriteBinding:binding,ecallWriteIdentity:identity},source:"a",buildSource:"a",paused:true,pc:"0x10018",pauseId:3,runRevision:1};
 assert.equal(currentEcallWrite(v),result);assert.equal(currentEcallWrite({...v,stale:true}),null);assert.equal(currentEcallWrite({...v,pauseId:2}),null);assert.equal(currentEcallWrite({...v,source:"b"}),null);assert.equal(currentEcallWrite({...v,paused:false}),null);
});
