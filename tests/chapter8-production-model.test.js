// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { decode, halfway } from "./fixtures/chapter8-model.js";
import { decodeFloat, decodedReading, setFloatField, roundingCases, roundingModes, roundMidpoint, dyadicText, decimalApproximation } from "../site/course/floating-model.js";
const read = async id => JSON.parse(await readFile(new URL("../content/chapter-8/"+id+".json",import.meta.url),"utf8"));
const key = r => [r.sign,r.exponent,r.fraction,r.kind,r.coefficient,r.power];

test("8.1 production decoder agrees with independent authored fixture for every worked/fresh pattern", async()=>{
  const lesson = await read("read-binary32");
  for (const pattern of [lesson.model.reset,...lesson.model.cases.map(r=>r[0]),...lesson.model.fresh.map(r=>r[0])])
    assert.deepEqual(key(decodeFloat(pattern,32)), key(decode(pattern,32)), pattern);
  const reads = {
    "3fc00000":["3 × 2^-1","1.5"],"00000000":["+0","+0"],"80000000":["−0","−0"],
    "00000001":["2^-149","1.401298464e-45"],"007fffff":["8388607 × 2^-149","1.175494211e-38"],
    "00800000":["2^-126","1.175494351e-38"],"7f800000":["+infinity","+infinity"],"ff800000":["−infinity","−infinity"],
    "7fc00000":["quiet NaN","Not a number"],"7f800001":["signaling NaN","Not a number"],
    "bf000000":["−2^-1","−0.5"],"40400000":["3","3"],"80000001":["−2^-149","−1.401298464e-45"],"ffc00000":["quiet NaN","Not a number"]
  };
  for(const [p,expected] of Object.entries(reads)){
    const {exact,decimal}=decodedReading(decodeFloat(p,32));assert.deepEqual([exact,decimal],expected,p);
  }
  for(const malformed of ["1","3fc0000g","3fc000000"," 3fc00000","0x3fc00000"])assert.throws(()=>decodeFloat(malformed,32));
  assert.equal(setFloatField("3fc00000",32,"sign",1n),"bfc00000");
  assert.equal(setFloatField("3fc00000",32,"exponent",128n),"40400000");
  assert.equal(setFloatField("3fc00000",32,"fraction",0n),"3f800000");
  assert.throws(()=>setFloatField("3fc00000",32,"fraction",0x800000n));
});

test("8.2 production binary64 decoder keeps all bits and decimal approximation uses exact dyadic arithmetic",()=>{
  for(const p of ["3ff0000000000000","3ff0000000000001","3ff0000000000002","0000000000000001","7fefffffffffffff","8000000000000000","7ff0000000000000","fff8000000000000"])
    assert.deepEqual(key(decodeFloat(p,64)),key(decode(p,64)),p);
  const binary64=decodeFloat("3ff0000000000001",64);
  assert.equal(binary64.fraction,1n);
  assert.equal(dyadicText(binary64.coefficient,binary64.power),"4503599627370497 × 2^-52");
  assert.equal(decodedReading(decodeFloat("0000000000000001",64)).decimal,"4.940656458e-324");
  assert.equal(decodedReading(decodeFloat("7fefffffffffffff",64)).decimal,"1.797693135e308");
  assert.equal(decimalApproximation(99999999996n,0),"1e11");
  assert.equal(setFloatField("3ff0000000000000",64,"fraction",0xfffffffffffffn),"3fffffffffffffff");
  assert.throws(()=>setFloatField("3ff0000000000000",64,"fraction",1n<<52n));
});

test("8.2 production exact midpoint arithmetic matches every independent mode and authored midpoint/fresh case",async()=>{
  const lesson=await read("precision-binary64-rounding");
  const expectedRows=lesson.model.midpoints.map(row=>row.slice(1));
  for(const [i,c] of roundingCases.entries()){
    const chosen=roundingModes.map(mode=>roundMidpoint(c,mode).chosen.pattern);
    assert.deepEqual(chosen,roundingModes.map(mode=>halfway(c.a,c.b,c.sign,mode.toLowerCase())));
    if(i<3)assert.deepEqual(chosen,expectedRows[i]);
  }
  const readings=roundingCases.map(c=>roundMidpoint(c,"RNE"));
  assert.deepEqual(readings.map(x=>dyadicText(x.midpoint.coefficient,x.midpoint.power)),[
    "16777217 × 2^-24","9007199254740993 × 2^-53","-16777217 × 2^-24","16777219 × 2^-24","9007199254740995 × 2^-53","16777217","9007199254740993"
  ]);
  assert.deepEqual(readings.map(x=>dyadicText(x.spacing.coefficient,x.spacing.power)),["2^-23","2^-52","2^-23","2^-23","2^-52","2^1","2^1"]);
  assert.equal(readings[2].lower.pattern,"bf800001");assert.equal(readings[2].upper.pattern,"bf800000");
  assert.deepEqual(readings.slice(3).map(x=>x.chosen.pattern),["3f800002","3ff0000000000002","4b800000","4340000000000000"]);
  assert.throws(()=>roundMidpoint({...roundingCases[0],b:"3f800002"},"RNE"));
  assert.throws(()=>roundMidpoint({...roundingCases[0],a:"7f7fffff",b:"7f800000"},"RNE"));
});
