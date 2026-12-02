// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {src,bytes,regs,sym,memory,step,observe} from "./fixtures/chapter4-runtime.js";
const fixture=n=>readFile(new URL("./fixtures/chapter4-equivalence/"+n+".s",import.meta.url),"utf8");
const sha=x=>createHash("sha256").update(x).digest("hex");
test("approved legacy objective equivalence retains exact distinct positive memory cases",async()=>{
 const l=await fixture("unsigned-byte-offset"),h=await fixture("narrow-halfword-roundtrip");
 for(const [data,expected] of [[[7,250,3],250],[[9,0,4],0],[[3,128,5],128]]){
  const p=l.replace(".byte 7,250,3",".byte "+data.join(","));
  await observe(p,"inspect_load",(vm,b)=>{const a=sym(b,"lesson_data");regs(vm,{t0:a});memory(vm,a,data);step(vm);assert.equal(vm.read_pc(),sym(b,"inspect_result"));regs(vm,{t0:a,t2:expected});memory(vm,a,data);
   console.log("OFFSET_ONE",JSON.stringify({data,actual:expected,sourceSHA256:sha(p),elfSHA256:sha(b.elf)}));});
 }
 for(const [v,e,first,second] of [["0x12345678",0x5678,120,86],["0",0,0,0],["-1",65535,255,255]]){
  const p=h.replace("li t1,0x12345678","li t1,"+v),old=[161,178,195,212,229,246],after=[161,178,first,second,229,246];
  await observe(p,"inspect_store",(vm,b)=>{const a=sym(b,"lesson_data");regs(vm,{t0:a,t1:v});memory(vm,a,old);step(vm);assert.equal(vm.read_pc(),sym(b,"inspect_load"));memory(vm,a,after);step(vm);assert.equal(vm.read_pc(),sym(b,"inspect_result"));regs(vm,{t0:a,t1:v,t2:e});memory(vm,a,after);
   console.log("SH_LHU",JSON.stringify({value:v,actual:e,before:old,after,sourceSHA256:sha(p),elfSHA256:sha(b.elf)}));});
 }
 const p=(await src("load-store-eight-bytes")).replace("0x1122334455667788","0xffffffffffffffff");
 await observe(p,"line:ld t1, 8(t0)",(vm,b)=>{const a=sym(b,"lesson_data"),old=[...bytes("0x0102030405060708"),...bytes(-1),...bytes(0)],after=[...bytes("0x0102030405060708"),...bytes(-1),...bytes(-1)];
  regs(vm,{t0:a});memory(vm,a,old);step(vm);regs(vm,{t0:a,t1:-1});memory(vm,a,old);step(vm);regs(vm,{t0:a,t1:-1});memory(vm,a,after);
  console.log("LD_SD_ALL_ONES",JSON.stringify({value:"0xffffffffffffffff",before:old,after,sourceSHA256:sha(p),elfSHA256:sha(b.elf)}));});
});
