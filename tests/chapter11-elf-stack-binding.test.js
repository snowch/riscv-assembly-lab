// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import {linkedElfStack,sampleElfStack,currentElfStack} from "../site/course/elf-stack-observation.js";
const lesson={id:"elf-load-stack",elfStackReference:true,kind:"program",language:"asm"};
const elf={entry:0x10000,tables:new Map([[1,[{name:"_start",value:0x10000,section:1},{name:"inspect_result",value:0x10020,section:1},{name:"marker",value:0x11000,section:2,size:0}]]]),sections:[null,{address:0x10000,size:0x30,flags:6,type:1},{address:0x11000,size:8,flags:3,type:1}]};
const segments=[{address:0x10000,memorySize:0x30,flags:5},{address:0x11000,memorySize:8,flags:6}];
const binding=linkedElfStack(lesson,elf,segments),identity={source:"a".repeat(64),elf:"b".repeat(64)};
test("11.2 selected program binds exact linked entry and eight-byte marker",()=>{
 assert.deepEqual(binding,{entry:0x10000,result:0x10020,marker:0x11000,extent:8});
 assert.equal(linkedElfStack({...lesson,elfStackReference:false},elf,segments),null);
});
test("11.2 current entry and result observations separate linked declarations from actual samples",()=>{
 const regs={sp:"0x1fff0",t0:"0x11000",t2:"0x1122334455667788",s0:"0x20000",s3:"0x0"};
 const entry={pc:"0x10000",sp:"0x20000"},bytes=[136,119,102,85,68,51,34,17];
 let calls=0;const observe=(address,count)=>{calls++;assert.equal(address,0x11000n);assert.equal(count,8);return bytes;};
 const args={lesson,binding,registers:regs,entry,runRevision:1,pauseId:2,identity,observe};
 const initial=sampleElfStack({...args,pc:0x10000n});assert.equal(initial.result,null);assert.equal(calls,0);
 const result=sampleElfStack({...args,pc:0x10020n});assert.deepEqual(result.result.bytes,bytes);assert.equal(calls,1);
 const view={state:{elfStack:result,registers:regs},build:{elfStackBinding:binding,elfStackIdentity:identity},paused:true,source:"current",buildSource:"current",pc:"0x10020",pauseId:2,runRevision:1};
 assert.equal(currentElfStack(view),result);
 assert.equal(currentElfStack({...view,stale:true}),null);
 assert.equal(currentElfStack({...view,source:"edited"}),null);
 assert.equal(currentElfStack({...view,paused:false}),null);
 assert.equal(currentElfStack({...view,pauseId:3}),null);
 assert.equal(currentElfStack({...view,runRevision:2}),null);
});
