import test from "node:test";
import assert from "node:assert/strict";
import { currentFp, fpReading, fpBytes } from "../site/course/fp-reference.js";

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
