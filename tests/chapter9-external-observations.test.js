import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const source=new URL("../content/chapter-9/",import.meta.url);
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
test("recorded external observations bind exact authored Linux source and scoped profiles",async()=>{
 const observations=JSON.parse(await readFile(new URL("external-observations.json",source),"utf8"));
 const files={
 "9.2 Zbb starter":"zbb-bit-operations-linux.s","9.2 scalar comparison":"zbb-bit-operations-scalar-linux.s",
 "9.3 length":"vector-length-linux.s","9.4 loads":"vector-load-add-store-linux.s",
 "9.5 mask":"vector-mask-strip-mining-linux.s","9.6 repaired array add":"scalar-vector-add-reference-linux.s"
 };
 assert.equal(observations.records.length,10);
 for(const record of observations.records){
  const key=Object.keys(files).find(k=>record.label.startsWith(k));
  assert.ok(key);
  const bytes=await readFile(new URL(files[key],source));
  assert.equal(digest(bytes),record.sourceSHA256);
  if(record.label.startsWith("9.3")){
   const vlen=Number(record.cpu.match(/vlen=(\d+)/)[1]),v=record.values;
   assert.equal(v[2]*8,vlen);assert.equal(v[1],v[3]);assert.equal(v[4],0xd0);
   assert.ok(v[1]>=Math.min(vlen/32,6)&&v[1]<=vlen/32);
  }
  if(record.label.startsWith("9.5")){
   let covered=0;
   for(const [vl,offset,remaining] of record.iterations){
    assert.equal(offset,covered*4);assert.equal(remaining,11-covered);assert.ok(vl>0&&vl<=remaining);covered+=vl;
   }
   assert.equal(covered,11);
  }
 }
 const calibration=observations.elen64Configuration.records;
 assert.equal(calibration.length,2);
 const modified=(await readFile(new URL("vector-length-linux.s",source),"utf8")).replace("e32,m1","e64,m1");
 for(const record of calibration){
  assert.equal(record.sourceSHA256,digest(modified));assert.equal(record.values[4],0xd8);
  assert.equal(record.values[1],record.values[3]);assert.equal(record.values[2]*8,Number(record.cpu.match(/vlen=(\d+)/)[1]));
 }
});
test("9.5 safe repair and preservation records match exact source, bounds and actual CSR/store readings",async()=>{
 const {safe95:{records}}=JSON.parse(await readFile(new URL("external-observations.json",source),"utf8"));
 assert.equal(records.length,18);
 const original=[-3,0,2,-1,5,-8,7,0,-2,9,-10];
 const read=async name=>readFile(new URL(name,source),"utf8");
 const repaired=await read("vector-mask-strip-mining-advance-linux.s");
 const zero=await read("vector-mask-strip-mining-zero-stride-linux.s");
 const preserve=await read("vector-mask-tail-preservation-linux.s");
 assert.equal(zero.replace("li t1,0","slli t1,t0,2"),repaired);
 for(const vlen of [128,256]){
  const profile=records.filter(r=>r.cpu.includes("vlen="+vlen+","));
  assert.equal(profile.length,9);
  const bad=profile.find(r=>r.label.includes("zero-stride"));
  assert.equal(bad.sourceSHA256,digest(zero));
  assert.deepEqual(bad.values,[0,0,...(vlen===128?[7,0,2,9,5,-8,7,0,-2,9,-10]:[7,0,2,9,5,2,7,0,-2,9,-10]),0x13579bdf]);
  for(const n of [0,1,5,11,17]){
   const r=profile.find(r=>r.label.includes("corrected n"+n+" "));
   const values=n===17?Array.from({length:17},(_,i)=>-1-i):original;
   const sourceText=n===11?repaired:repaired.replace(/^values: \.word .*$/m,"values: .word "+values.join(",")).replace("li a1,11","li a1,"+n);
   assert.equal(r.sourceSHA256,digest(sourceText));
   assert.deepEqual(r.values,[0,4*n,...values.map((x,i)=>i<n&&x<0?x+10:x),0x13579bdf]);
   let covered=0;
   for(const [vl,offset,remaining] of r.iterations){
    assert.ok(vl>0&&vl<=remaining&&vl<=vlen/32);assert.equal(offset,4*covered);assert.equal(remaining,n-covered);covered+=vl;
   }
   assert.equal(covered,n);
  }
  let covered=0;
  for(const [vl,offset,remaining] of bad.iterations){
   assert.ok(vl>0&&vl<=remaining&&vl<=vlen/32);assert.equal(offset,0);assert.equal(remaining,11-covered);covered+=vl;
  }
  assert.equal(covered,11);
  const max=vlen/32;
  for(const [name,code,vl,updated] of [
   ["starter",preserve,3,[10,10]],
   ["fresh A",preserve.replace("li t1,2","li t1,1").replace("vadd.vi v8,v8,3","vadd.vi v8,v8,-2"),3,[5]],
   ["fresh B",preserve.replace("li t2,3","li t2,2").replace("vadd.vi v8,v8,3","vadd.vi v8,v8,5"),2,[12,12]]
  ]){
   const r=profile.find(r=>r.label.includes("preservation "+name+" "));
   assert.equal(r.sourceSHA256,digest(code));
   assert.deepEqual(r.csr,[[max,16],[vl,16],[max,16]]);
   assert.deepEqual(r.values,[max,vl,max,max,16,...updated,...Array(max-updated.length).fill(7),...Array(8-max).fill(-99),0x13579bdf]);
  }
 }
});
