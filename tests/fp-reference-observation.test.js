import test from "node:test";
import assert from "node:assert/strict";
import { currentFp, fpReading, fpBytes, compactFpSummary, touchedDestination, activityFpSummary, contextObservation } from "../site/course/fp-reference.js";

const hex="0xffffffff3fc00000";
const identity={runId:"a",elfSHA256:"b",programSHA256:"c"};
const cp=()=>({
  paused:true,busy:false,stale:false,pc:"0x0000000000010000",pauseId:2,
  build:{fpIdentity:{...identity}},
  state:{fpObservation:{...identity,pc:"0x0000000000010000",pauseId:2,available:true,
    source:"architectural-user-fpr",fcsr:"0x0000000000000001",frm:0,fflags:1,registers:Array(32).fill(hex)}},
});
test("only the current direct pause with matching build identity supplies FP data",()=>{
  assert.equal(currentFp(cp()).registers[0],hex);
  for(const [mutate] of [
    [v=>v.stale=true],[v=>v.busy=true],[v=>v.paused=false],[v=>v.pauseId++],
    [v=>v.pc="0x0000000000010004"],[v=>v.build.fpIdentity.elfSHA256="other"],
    [v=>v.build.fpIdentity.programSHA256="other"],[v=>v.build.fpIdentity.runId="other"],
    [v=>v.state.fpObservation.available=false],[v=>v.state.fpObservation.source="integer-report"],
    [v=>v.state.fpObservation.registers=[]],[v=>v.state.fpObservation.fflags=0],
    [v=>v.state.fpObservation.frm=2],
  ]){const view=cp();mutate(view);assert.equal(currentFp(view),null);}
});
test("actual raw format has exact derived readings and requires valid boxing",()=>{
  assert.match(fpReading(hex,32),/boxed · normal · 3 × 2\^-1/);
  assert.match(fpReading("0xc004000000000000",64),/D · normal · -5 × 2\^-1/);
  assert.match(fpReading("0x000000003fc00000",32),/Not NaN-boxed/);
});
test("actual bytes require current named, linked and present observed range",()=>{
  const v={build:{dataSymbols:[{name:"src_s",address:0x11000,end:0x11004,bound:"next-label"}],segments:[{address:0x11000,fileSize:8,flags:2}]},state:{memory:{address:"0x0000000000011000",bytes:[0,0,192,63,68,51,34,17]}}};
  assert.deepEqual(fpBytes(v,"src_s",4),["0x11000","00 00 c0 3f"]);
  assert.equal(fpBytes(v,"src_s",8),null);
  assert.equal(fpBytes(v,"missing",4),null);
  v.state.memory.bytes=[0,0];assert.equal(fpBytes(v,"src_s",4),null);
});

test("compact teaching feedback preserves distinct actual FP and accrued flag readings",()=>{
  const v=cp(),fp=v.state.fpObservation;
  fp.registers[2]="0xffffffff3f800000"; fp.registers[3]="0xffffffff3f800001";
  const result=compactFpSummary(v,fp,false,32,true,null,"NX");
  assert.deepEqual(result,{current:"Actual inspect_result · fflags 1 (NX)",last:"RNE ft2 0x3f800000 (boxed S)",destination:"RUP ft3 0x3f800001 (boxed S)"});
  assert.match(compactFpSummary(v,fp,false,32,false,{text:"fadd.s ft3,ft0,ft1,rup"},"none").current,/Before fadd.s · current \(may be incoming\)/);
});
test("compact transfer feedback uses the actual current named memory windows and a traced ordinary store",()=>{
  const v=cp(),fp=v.state.fpObservation;
  v.build.segments=[{address:0x11000,fileSize:32,flags:2}];
  v.build.dataSymbols=[{name:"dst_s",address:0x11010,end:0x11014,bound:"next-label"},{name:"dst_d",address:0x11018,end:0x11020,bound:"section-end"}];
  v.build.disassembly=[{address:0xfffc,text:"fsw ft0,16(t0)"}];
  v.state.memory={address:"0x0000000000011000",bytes:[...Array(16).fill(0),0,0,192,63,0,0,0,0,0,0,0,0,0,0,4,192]};
  v.state.registers={t0:"0x0000000000011000"};
  v.lastStep={from:"0x000000000000fffc",to:v.pc};
  fp.registers[1]="0xc004000000000000";
  assert.equal(touchedDestination(v),"dst_s");
  const step=compactFpSummary(v,fp,true,32,false,{text:"fsd ft1,24(t0)"},"none");
  assert.equal(step.last,"dst_s (stored): 00 00 c0 3f");
  assert.equal(step.destination,"dst_d: 00 00 00 00 00 00 04 c0");
  assert.equal(step.inputs,"ft0 0x3fc00000 (boxed S)\nft1 0xc004000000000000");
  const checkpoint=compactFpSummary({...v,lastStep:null},fp,true,32,true,null,"none");
  assert.equal(checkpoint.last,"dst_s: 00 00 c0 3f");
  assert.equal(checkpoint.destination,"dst_d: 00 00 00 00 00 00 04 c0");
  const unavailable=compactFpSummary({...v,state:{...v.state,memory:null}},fp,true,32,true,null,"none");
  assert.equal(unavailable.last,"dst_s: Unavailable");assert.equal(unavailable.destination,"dst_d: Unavailable");
});

test("distinct activity-local reading slots use actual current FPR or integer register snapshots",()=>{
  const v=cp(),fp=v.state.fpObservation;
  fp.registers[2]="0xffffffffbf800001";fp.registers[3]="0xffffffffbf800000";
  v.activity="negative";
  assert.match(activityFpSummary(v,fp,"rounding",true,null,"NX").last,/RDN slot ft2 0xbf800001/);
  v.activity="conversion";v.state.registers={s0:"0x0000000000000001",s1:"0xfffffffffffffffe",s2:"0x0000000000000001",s3:"0xfffffffffffffffd"};
  const convert=activityFpSummary(v,fp,"rounding",true,null,"NX");
  assert.equal(convert.last,"RNE slot s1 -2 · flags 1");assert.equal(convert.destination,"RMM slot s3 -3 · flags 1");
  v.activity="sticky";v.state.registers={s0:"0x0000000000000008",s1:"0x0000000000000009",s2:"0x0000000000000000"};
  assert.equal(activityFpSummary(v,fp,"rounding",true,null,"none").destination,"8 → 9 → 0");
});
test("ABI result shows current direct fa0 and fs0 with actual entry/current stack relation",()=>{
  const v=cp(),fp=v.state.fpObservation;
  v.state.registers={sp:"0x0000000000012000"};v.state.initial={sp:v.state.registers.sp};
  fp.registers[10]="0x4014000000000000";fp.registers[8]="0x401c000000000000";
  const result=activityFpSummary(v,fp,"abi",true,null,"none");
  assert.equal(result.inputs,"fa0 0x4014000000000000");assert.equal(result.last,"fs0 0x401c000000000000");
  assert.equal(result.destination,"sp matches entry · aligned");
});

test("context named current observations use actual distinct address-space readings and do not relabel inherited PID",()=>{
 const v=cp(),fp=v.state.fpObservation,spaces=new Map(),labels=["parent_before_fork","child_inherited","child_before_sleep","child_resumed","parent_resumed"];
 v.build.symbols=[{name:"child_inherited",address:Number(BigInt(v.pc))}];
 fp.addressSpace="0x8000000000080f7e";v.state.registers={s0:"0x0000000000000004"};
 const inherited=contextObservation(v,fp,labels,spaces);
 assert.equal(inherited.label,"child_inherited");assert.equal(inherited.pid,null);assert.equal(inherited.addressSpace,fp.addressSpace);
 v.build.symbols=[{name:"child_before_sleep",address:Number(BigInt(v.pc))}];v.state.registers.s0="0x0000000000000005";
 const child=contextObservation(v,fp,labels,spaces);
 assert.equal(child.pid,"5");assert.equal(child.space,inherited.space);
});
