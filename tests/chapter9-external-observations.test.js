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
