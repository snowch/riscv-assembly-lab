// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {openingDestination} from "../site/course/live-step-summary.js";
const tracked=["zero","t0","t1","t2"];
test("bounded linked opening destinations include equal-value writes but never infer source roles",()=>{
 for(const [bytes,wanted] of [
  ["b3 83 62 00","t2"], // add t2,t0,t1
  ["93 03 c0 00","t2"], // addi t2,x0,12
  ["b7 02 00 00","t0"], // lui t0,0
  ["9b 82 12 00","t0"], // addiw t0,t0,1
  ["33 80 62 00",null], // add x0,t0,t1
  ["63 84 02 00",null], // beq t0,x0,8
  ["23 30 73 00",null], // sd t2,0(t1)
  ["ef 03 40 00",null], // jal t2,4
  ["73 00 00 00",null], // ecall
  ["33 8e 62 00",null], // untracked t3
  ["b3 83 62 02",null], // mul (not in bounded opening decoder)
  ["xx 83 62 00",null],["01 00",null],[undefined,null]
 ])assert.equal(openingDestination({bytes,text:"add t2,t0,t1"},tracked),wanted,bytes);
});
