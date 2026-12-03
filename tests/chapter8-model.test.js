// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {decode,halfway} from "./fixtures/chapter8-model.js";
test("8.1 exact binary32 sign/class/coefficients including negative subnormal",()=>{
 const rows=[["3fc00000","normal",0,12582912n,-23],["00000000","zero",0,0n,-149],["80000000","zero",1,0n,-149],["00000001","subnormal",0,1n,-149],["007fffff","subnormal",0,8388607n,-149],["00800000","normal",0,8388608n,-149],["7f800000","infinity",0,null,null],["ff800000","infinity",1,null,null],["7fc00000","quiet NaN",0,null,null],["7f800001","signaling NaN",0,null,null],["bf000000","normal",1,-8388608n,-24],["40400000","normal",0,12582912n,-22],["80000001","subnormal",1,-1n,-149],["ffc00000","quiet NaN",1,null,null]];
 for(const [hex,kind,sign,c,p] of rows){const r=decode(hex,32);assert.deepEqual([r.kind,r.sign,r.coefficient,r.power],[kind,sign,c,p]);}
 assert.throws(()=>decode("7f80000g",32));assert.throws(()=>decode("1",32));
});
test("8.2 binary64 exact fields and halfway policies, ties-even and representability",()=>{
 for(const [bits,a,b] of [[32,"3f800000","3f800001"],[64,"3ff0000000000000","3ff0000000000001"]]){
  const d=decode(a,bits),n=decode(b,bits);assert.equal(n.coefficient-d.coefficient,1n);assert.equal(d.power,bits===32?-23:-52);
  assert.deepEqual(["rne","rtz","rdn","rup","rmm"].map(m=>halfway(a,b,0,m)),[a,a,a,b,b]);
  if(bits===32)assert.deepEqual(["rne","rtz","rdn","rup","rmm"].map(m=>halfway(a,b,1,m)),["bf800000","bf800000","bf800001","bf800000","bf800001"]);
 }
 assert.equal(halfway("3f800001","3f800002",0,"rne"),"3f800002");assert.equal(halfway("3ff0000000000001","3ff0000000000002",0,"rne"),"3ff0000000000002");
 const s=decode("4b800000",32),d=decode("4340000000000000",64);assert.equal(s.coefficient<<BigInt(s.power),1n<<24n);assert.equal(d.coefficient<<BigInt(d.power),1n<<53n);
 assert.equal(halfway("4b800000","4b800001",0,"rne"),"4b800000");assert.equal(halfway("4340000000000000","4340000000000001",0,"rne"),"4340000000000000");
});
