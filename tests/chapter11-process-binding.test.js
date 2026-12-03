// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import {linkedProcess,createProcessSampler,currentProcess} from "../site/course/process-observation.js";
const lesson={id:"timer-context-switch",kind:"program",language:"asm",processReference:true};
const entries=[["parent_before",0x1001c],["child_after",0x10044],["parent_after",0x1002c],["inspect_result",0x1005c]];
const elf={tables:new Map([[1,entries.map(([name,value])=>({name,value,section:1}))]]),sections:[null,{flags:6,address:0x10000,size:0x80}]};
const binding=linkedProcess(lesson,elf),identity={source:"a".repeat(64),elf:"b".repeat(64)};
test("ordinary 11.5 distinct actual linked user checkpoints",()=>{
 assert.deepEqual(binding,Object.fromEntries(entries));
 assert.equal(linkedProcess({...lesson,processReference:false},elf),null);
});
test("ordinary parent/child checkpoint history is current and not inferred on normal Run",()=>{
 const sampler=createProcessSampler();
 const observations=[["parent_before",{s0:"17",s1:"29",s2:"8",s3:"0"}],["child_after",{s0:"99",s1:"101",s2:"0",s3:"0"}],["parent_after",{s0:"17",s1:"29",s2:"8",s3:"8"}],["inspect_result",{s0:"17",s1:"29",s2:"8",s3:"8"}]];
 const sample=(sampler,stage,regs,pauseId)=>sampler({lesson,binding,pc:BigInt(binding[stage]),registers:regs,identity,runRevision:1,pauseId});
 let result;for(const [i,[stage,regs]] of observations.entries())result=sample(sampler,stage,regs,i+1);
 assert.deepEqual(result.history.map(row=>row.stage),observations.map(row=>row[0]));
 assert.equal(sample(sampler,"inspect_result",observations[3][1],4).history.length,4);
 const direct=sample(createProcessSampler(),"inspect_result",observations[3][1],1);assert.deepEqual(direct.history.map(r=>r.stage),["inspect_result"]);
 const v={state:{processObservation:result,registers:observations[3][1]},build:{processBinding:binding,processIdentity:identity},source:"a",buildSource:"a",paused:true,pc:String(binding.inspect_result),pauseId:4,runRevision:1};
 assert.equal(currentProcess(v),result);assert.equal(currentProcess({...v,stale:true}),null);assert.equal(currentProcess({...v,source:"b"}),null);assert.equal(currentProcess({...v,pauseId:3}),null);assert.equal(currentProcess({...v,paused:false}),null);
});
