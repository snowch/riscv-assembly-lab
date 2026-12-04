// Copyright © 2026 Christopher Snow
// Test-only exact ordinary independently written 14.1 program. No arbitrary
// program/target input, new runtime observer, fault, or outside-range access.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {build,execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {observedBytes} from "../site/course/debugging.js";
import {ownStatsSource,withSavedRegisterSentinels} from "./fixtures/chapter14-own-array.js";
const c=JSON.parse(await readFile(new URL("../content/chapter-14/array-statistics.json",import.meta.url),"utf8"));
const data=c.blankTaskContract.dataSpecification.source;
const sha=x=>createHash("sha256").update(x).digest("hex"),hex=x=>"0x"+x.toString(16);
const saved=[8,9,18,19,20,21,22,23,24,25,26,27];
const guardBefore=0x1122334455667788n,guardAfter=0x7766554433221100n;
const words=xs=>xs.flatMap(x=>{const bytes=new Uint8Array(8);new DataView(bytes.buffer).setBigUint64(0,BigInt.asUintN(64,BigInt(x)),true);return [...bytes];});
const addr=(elf,n)=>{assert.ok(elf.symbols.has(n),n);return BigInt(elf.symbols.get(n).value);};
const snapshot=vm=>saved.map(r=>vm.read_register(r));
function oneWord(elf,pc){return elf.view.getUint32(elf.offset(Number(pc)),true);}
async function verifyOwn(row,seeded=false){
 const values=row.input.map(BigInt),expected=row.expected.map(BigInt);
 const ordinary=ownStatsSource(row.input,data),source=seeded?withSavedRegisterSentinels(ordinary):ordinary;
 const built=await build(source,{id:c.id,kind:c.kind,language:c.language,statsReference:true});
 assert.equal(built.program,source);
 const elf=readElf(built.elf),stats=addr(elf,"stats"),inspect=addr(elf,"inspect_result"),base=addr(elf,"values"),end=addr(elf,"end_values"),out=addr(elf,"out");
 const inputLen=values.length*8;
 assert.equal(end-base,BigInt(inputLen));assert.equal(base%8n,0n);assert.equal(out%8n,0n);
 assert.equal(addr(elf,"before"),base-8n);assert.equal(addr(elf,"after"),end);
 assert.equal(addr(elf,"out_before"),out-8n);assert.equal(addr(elf,"out_after"),out+24n);
 const callLine=source.split("\n").findIndex(l=>l.trim()==="call stats")+1;
 const returnPC=BigInt(built.allInstructions.find(i=>i.sourceLine===callLine+1).address);
 const routine=built.allInstructions.filter(i=>BigInt(i.address)>=stats);
 assert.ok(routine.length>0&&routine.at(-1).text.trim()==="ret");
 const linked=new Map(routine.map(i=>[BigInt(i.address),i.text.replace(/\s+/g," ")]));
 const result=execute(built.elf,{debugEntry:stats});assert.ok(result.paused);
 const vm=result.vm;
 try{
  assert.equal(vm.read_pc(),stats);
  const sp=vm.read_register(2),ra=vm.read_register(1),beforeSaved=snapshot(vm);
  assert.equal(sp%16n,0n);assert.equal(ra,returnPC);
  if(seeded)assert.deepEqual(beforeSaved,Array.from({length:12},(_,i)=>BigInt(16+i)));
  const a0=vm.read_register(10),a1=vm.read_register(11),a2=vm.read_register(12),byteCount=vm.read_register(5);
  assert.equal(a0,values.length?base:0n);assert.equal(a1,BigInt(values.length));assert.equal(a2,out);
  if(values.length)assert.equal(byteCount,BigInt(inputLen));
  // Only named allocated regions of this exact ordinary source, checked above.
  assert.deepEqual(observedBytes(vm,base-8n,inputLen+16),words([guardBefore,...values,guardAfter]));
  assert.deepEqual(observedBytes(vm,out-8n,40),words([guardBefore,0n,0n,0n,guardAfter]));
  const loads=[],stores=[];let steps=0;
  while(vm.read_pc()!==returnPC){
   assert.ok(++steps<=1000,"ordinary complete assessment returned within bound");
   const pc=vm.read_pc(),instruction=linked.get(pc);assert.ok(instruction,"actual PC within exact linked stats routine");
   const word=oneWord(elf,pc),opcode=word&127;
   // Scope trace to the fixed known ordinary input/output accesses in this
   // authored test solution. Check linked opcode/address BEFORE stepping.
   // Never execute a load outside the named input or any unsupported access.
   if(opcode===3){
    assert.match(instruction,/^ld t[02],0\(a0\)$/);assert.equal((word>>>12)&7,3);assert.equal((word>>>15)&31,10);assert.equal(word>>20,0);
    const address=vm.read_register(10);
    assert.ok(values.length>0&&address>=base&&address+8n<=end&&address%8n===0n);
    vm.run_cycles(1);
    const afterPC=vm.read_pc(),rd=(word>>>7)&31,actualLoaded=vm.read_register(rd);
    assert.equal(afterPC,pc+4n);
    assert.equal(actualLoaded,BigInt.asUintN(64,values[Number((address-base)/8n)]));
    loads.push({pc,address,instruction,afterPC,actualLoaded});
    continue;
   }else if(opcode===0x23){
    assert.match(instruction,/^sd t[234],(?:0|8|16)\(a2\)$/);
    assert.equal((word>>>12)&7,3);assert.equal((word>>>15)&31,12);
    const imm=BigInt.asIntN(12,BigInt(((word>>>25)<<5)|((word>>>7)&31))),address=vm.read_register(12)+imm;
    assert.ok([out,out+8n,out+16n].includes(address));
    vm.run_cycles(1);
    const afterPC=vm.read_pc();assert.equal(afterPC,pc+4n);
    stores.push({pc,address,instruction,afterPC});
    continue;
   }
   vm.run_cycles(1);
  }
  const actualReturn=vm.read_pc(),afterSaved=snapshot(vm),returnedSP=vm.read_register(2),returnedRA=vm.read_register(1);
  assert.equal(actualReturn,returnPC);assert.equal(returnedSP,sp);assert.equal(returnedRA,ra);assert.deepEqual(afterSaved,beforeSaved);
  const distinct=[...new Set(loads.map(x=>x.address))].sort((a,b)=>a<b?-1:a>b?1:0);
  assert.deepEqual(distinct,values.map((_,i)=>base+8n*BigInt(i)));
  // This independent implementation actually uses one load per element. The
  // rubric validates DISTINCT addresses, not a required instruction count.
  if(values.length===0)assert.equal(loads.length,0,"explicit null/zero ordinary case performs no input read");
  assert.deepEqual(stores.map(x=>x.address),[out,out+8n,out+16n]);
  const inputRegion=observedBytes(vm,base-8n,inputLen+16),outputRegion=observedBytes(vm,out-8n,40);
  assert.deepEqual(inputRegion,words([guardBefore,...values,guardAfter]));
  const actualOut=outputRegion.slice(8,32);
  assert.deepEqual(actualOut,words(expected));
  assert.deepEqual(outputRegion,words([guardBefore,...expected,guardAfter]));
  const actualWord=(bytes,offset)=>new DataView(Uint8Array.from(bytes).buffer).getBigUint64(offset,true);
  assert.equal(vm.run_until_breakpoints(new BigUint64Array([inspect]),200),true);
  const literal=[8,9,18].map(r=>BigInt.asIntN(64,vm.read_register(r)));
  assert.deepEqual(literal,expected);
  let serial=result.output.replaceAll("\r","");
  for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){
   vm.run_cycles(100000);for(let byte;(byte=vm.get_output())!==0;)if(byte!==13)serial+=String.fromCharCode(byte);
  }
  assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  const trace=xs=>xs.map(x=>({pc:hex(x.pc),address:hex(x.address),instruction:x.instruction,afterPC:hex(x.afterPC),...(x.actualLoaded!=null?{actualLoaded:hex(x.actualLoaded)}:{})}));
  console.log("ORDINARY_14_1_ACTUAL",JSON.stringify({case:row.id,seeded,sourceSHA256:sha(source),elfSHA256:sha(built.elf),entry:hex(stats),input:{base:hex(base),end:hex(end),a0:hex(a0),a1:String(a1),a2:hex(a2),byteCount:values.length?String(byteCount):null},loads:trace(loads),distinct:distinct.map(hex),stores:trace(stores),spEntry:hex(sp),spReturn:hex(returnedSP),raEntry:hex(ra),raReturn:hex(returnedRA),returnPC:hex(actualReturn),savedEntry:beforeSaved.map(hex),savedReturn:afterSaved.map(hex),resultPC:hex(inspect),literal:literal.map(String),actualOutHex:Buffer.from(actualOut).toString("hex"),actualGuards:{before:hex(actualWord(inputRegion,0)),after:hex(actualWord(inputRegion,inputLen+8)),outBefore:hex(actualWord(outputRegion,0)),outAfter:hex(actualWord(outputRegion,32))},normalExitMarker:serial.match(/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/)[0],steps}));
 }finally{vm.free();}
}
test("14.1 ordinary independent own source visits actual distinct in-range elements and returns with ABI/result/guards",async()=>{
 for(const row of c.caseTable)await verifyOwn(row);
});
test("14.1 explicit ordinary caller seeded s0–s11 preserve actual values and SP across stats",async()=>{
 await verifyOwn(c.caseTable[0],true);
});
