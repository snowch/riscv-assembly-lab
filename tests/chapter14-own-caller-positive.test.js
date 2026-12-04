// Copyright © 2026 Christopher Snow
// Exact known ordinary positive separate caller practice, test-only. No
// negative execution, arbitrary program/target, device or memory probes.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {execute} from "../tools/course-runner.js";
import {registerIndex} from "../site/course/model.js";
import {readElf} from "../site/course/elf.js";
import {observedBytes} from "../site/course/debugging.js";
import {buildProject,files,relocations,hash} from "./fixtures/chapter14-project.js";
import {ownStatsLibrary} from "./fixtures/chapter14-own-array.js";
const root=new URL("../content/chapter-14/",import.meta.url);
const cfg=async n=>JSON.parse(await readFile(new URL(n+".json",root),"utf8"));
const c=await cfg("separate-caller"),array=await cfg("array-statistics");
const lib=ownStatsLibrary(array.blankTaskContract.dataSpecification.source);
const left=0x1122334455667788n,right=0x7766554433221100n;
const hex=x=>"0x"+x.toString(16),r=(vm,n)=>vm.read_register(registerIndex(n));
const words=xs=>xs.flatMap(v=>{const a=new Uint8Array(8);new DataView(a.buffer).setBigUint64(0,BigInt.asUintN(64,v),true);return [...a];});
const actualWord=(bytes,offset)=>new DataView(Uint8Array.from(bytes).buffer).getBigUint64(offset,true);
const savedNames=Array.from({length:12},(_,i)=>"s"+i);
const saved=vm=>savedNames.map(n=>r(vm,n));
const sym=(e,name)=>{const s=e.symbols.get(name);assert.ok(s,name);return s;},addr=(e,n)=>BigInt(sym(e,n).value);
const word=(e,pc)=>e.view.getUint32(e.offset(Number(pc)),true);
function finish(result){
 let serial=result.output.replaceAll("\r","");
 for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){
  result.vm.run_cycles(100000);
  for(let byte;(byte=result.vm.get_output())!==0;)if(byte!==13)serial+=String.fromCharCode(byte);
 }
 return serial.match(/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/)[0];
}
function linkedObjects(b,abi){
 const e=readElf(b.elf),start=readElf(b.objects["start.o"]),stats=readElf(b.objects["stats.o"]);
 assert.equal(sym(stats,"stats").info>>4,1);assert.notEqual(sym(stats,"stats").section,0);
 assert.equal(sym(e,"stats").info>>4,1);
 assert.equal(stats.symbols.has("_start"),false);
 if(abi){
  assert.equal(sym(start,"stats").section,0);
  assert.ok(relocations(b.objects["start.o"]).some(x=>x.symbol==="stats"));
 }else{
  const caller=readElf(b.objects["caller.o"]);
  assert.equal(sym(start,"run_case").section,0);
  assert.equal(sym(caller,"stats").section,0);
  assert.deepEqual([...caller.symbols].filter(([,s])=>s.section===0&&(s.info>>4)===1).map(([n])=>n),["stats"]);
  assert.ok(relocations(b.objects["caller.o"]).some(x=>x.symbol==="stats"));
 }
 return e;
}
function traceOwn(vm,e,ptr,input,out,returnPC){
 const start=addr(e,"stats"),again=addr(e,"again"),store=addr(e,"store");
 const loads=[],stores=[];let count=0;
 while(vm.read_pc()!==returnPC){
  assert.ok(++count<=1000,"ordinary routine returns");
  const pc=vm.read_pc();assert.ok(pc>=start&&pc<=store+12n,"known ordinary linked routine only");
  const op=word(e,pc),opcode=op&127;
  if(opcode===3){
   // Exact two input-load sites in this independently written fixed library.
   // Validate source's actual link and current input extent BEFORE execution.
   assert.ok(pc===start+16n||pc===again);assert.equal((op>>>12)&7,3);
   assert.equal((op>>>15)&31,10);assert.equal(op>>20,0);
   const address=r(vm,"a0");assert.ok(input.length&&address>=ptr&&address+8n<=ptr+8n*BigInt(input.length)&&address%8n===0n);
   vm.run_cycles(1);const after=vm.read_pc(),value=r(vm,pc===again?"t0":"t2");
   assert.equal(after,pc+4n);assert.equal(value,BigInt.asUintN(64,input[Number((address-ptr)/8n)]));
   loads.push({pc:hex(pc),address:hex(address),afterPC:hex(after),value:hex(value)});
   continue;
  }
  if(opcode===0x23){
   assert.ok([store,store+4n,store+8n].includes(pc));assert.equal((op>>>12)&7,3);assert.equal((op>>>15)&31,12);
   const imm=BigInt.asIntN(12,BigInt(((op>>>25)<<5)|((op>>>7)&31))),address=r(vm,"a2")+imm;
   assert.ok([out,out+8n,out+16n].includes(address));
   vm.run_cycles(1);assert.equal(vm.read_pc(),pc+4n);
   stores.push({pc:hex(pc),address:hex(address),afterPC:hex(vm.read_pc())});continue;
  }
  vm.run_cycles(1);
 }
 const distinct=[...new Set(loads.map(x=>x.address))];
 assert.deepEqual(distinct,input.map((_,i)=>hex(ptr+8n*BigInt(i))));
 if(!input.length)assert.equal(loads.length,0);
 assert.deepEqual(stores.map(x=>x.address),[hex(out),hex(out+8n),hex(out+16n)]);
 return {loads,distinct,stores};
}
async function verifyOwn(row,abi=false){
 const spec=c.projects[abi?row.abiPracticeProject:row.practiceProject],p=await files(spec.folder,spec.files);
 assert.equal(p["stats.s"],"");p["stats.s"]=lib;assert.doesNotMatch(lib,/^_start:|\becall\b/m);
 const b=await buildProject(p);assert.deepEqual(b.manifest.files,Object.fromEntries(Object.entries(p).map(([n,s])=>[n,hash(s)])));
 const e=linkedObjects(b,abi),target=addr(e,"inspect_result"),entry=addr(e,"stats");
 const input=row.input.map(BigInt),expected=row.expected.map(BigInt);
 const out=abi?addr(e,"out"):addr(e,"observed")+8n;
 if(!abi)assert.equal(sym(e,"observed").size,40);
 const inputGuarded=abi||row.id!=="starter"&&input.length>0;
 const inBase=input.length?(abi?addr(e,"values"):addr(e,"input")+(inputGuarded?8n:0n)):0n;
 if(abi){assert.equal(addr(e,"end_values")-addr(e,"values"),BigInt(input.length*8));assert.equal(addr(e,"out_before"),out-8n);assert.equal(addr(e,"out_after"),out+24n);}
 else if(input.length)assert.equal(sym(e,"input").size,input.length*8+(inputGuarded?16:0));
 const result=execute(b.elf,{debugEntry:entry});assert.ok(result.paused);
 const vm=result.vm;
 try{
  assert.equal(vm.read_pc(),entry);
  const sp=r(vm,"sp"),ra=r(vm,"ra"),beforeSaved=saved(vm),args={a0:r(vm,"a0"),a1:r(vm,"a1"),a2:r(vm,"a2")};
  assert.equal(args.a0,inBase);assert.equal(args.a1,BigInt(input.length));assert.equal(args.a2,out);assert.equal(sp%16n,0n);
  if(abi){
   assert.equal(ra,target);assert.deepEqual(beforeSaved,Array.from({length:12},(_,i)=>BigInt(16+i)));
   assert.equal(actualWord(observedBytes(vm,addr(e,"sp_before"),8),0),sp);
  }else{
   const caller=sym(e,"run_case");assert.ok(ra>=BigInt(caller.value)&&ra<BigInt(caller.value+caller.size));
  }
  const inputAddress=abi?addr(e,"before"):inputGuarded?inBase-8n:inBase;
  const inputWords=abi||inputGuarded?[left,...input,right]:input;
  if(inputWords.length)assert.deepEqual(observedBytes(vm,inputAddress,inputWords.length*8),words(inputWords));
  assert.deepEqual(observedBytes(vm,out-8n,40),words([left,0n,0n,0n,right]));
  const trace=traceOwn(vm,e,inBase,input,out,ra);
  const returnPC=vm.read_pc(),returnSP=r(vm,"sp"),returnRA=r(vm,"ra"),afterSaved=saved(vm);
  assert.equal(returnPC,ra);assert.equal(returnSP,sp);assert.equal(returnRA,ra);assert.deepEqual(afterSaved,beforeSaved);
  const inputBytes=inputWords.length?observedBytes(vm,inputAddress,inputWords.length*8):[];
  assert.deepEqual(inputBytes,words(inputWords));const outputBytes=observedBytes(vm,out-8n,40);
  assert.deepEqual(outputBytes,words([left,...expected,right]));
  if(!abi)assert.equal(vm.run_until_breakpoints(new BigUint64Array([target]),2000),true);
  assert.equal(vm.read_pc(),target);
  const literalA0=r(vm,"a0");if(!abi)assert.equal(literalA0,0n);
  const currentOutput=observedBytes(vm,out-8n,40);assert.deepEqual(currentOutput,outputBytes);
  const exitMarker=finish(result);
  console.log("14_2_OWN_ACTUAL",JSON.stringify({case:row.id,abi,manifest:b.manifest,actualEntry:hex(entry),args:Object.fromEntries(Object.entries(args).map(([n,v])=>[n,hex(v)])),actualInputBase:input.length?hex(inBase):null,actualInputEnd:input.length?hex(inBase+8n*BigInt(input.length)):null,trace,spEntry:hex(sp),spReturn:hex(returnSP),raEntry:hex(ra),raReturn:hex(returnRA),actualReturn:hex(returnPC),savedEntry:beforeSaved.map(hex),savedReturn:afterSaved.map(hex),actualInspect:hex(target),literalA0:hex(literalA0),cReturnCheckStatus:abi?null:String(literalA0),actualOutBytes:Buffer.from(currentOutput.slice(8,32)).toString("hex"),actualOutputGuards:[hex(actualWord(currentOutput,0)),hex(actualWord(currentOutput,32))],actualInputGuards:inputGuarded?[hex(actualWord(inputBytes,0)),hex(actualWord(inputBytes,inputBytes.length-8))]:null,exitMarker}));
 }finally{vm.free();}
}
test("14.2 ordinary independent blank-library transfer through C starter, explicit zero and both wrapping callers",async()=>{
 for(const id of ["starter","empty","max-wrap","min-wrap"])await verifyOwn(c.caseTable.find(r=>r.id===id));
});
test("14.2 ordinary independent blank-library transfer through explicit seeded ABI practice caller",async()=>{
 await verifyOwn(c.caseTable.find(r=>r.id==="starter"),true);
});
test("14.2 exact modified LP64-assert starter reference still links and returns its actual ordinary guarded result",async()=>{
 const spec=c.projects.reference,p=await files(spec.folder,spec.files),b=await buildProject(p),e=linkedObjects(b,false);
 const target=addr(e,"inspect_result"),out=addr(e,"observed");assert.equal(sym(e,"observed").size,40);
 const result=execute(b.elf,{debugEntry:target});assert.ok(result.paused);
 try{
  const vm=result.vm;assert.equal(vm.read_pc(),target);assert.equal(r(vm,"a0"),0n);
  const bytes=observedBytes(vm,out,40);assert.deepEqual(bytes,words([left,-5n,7n,5n,right]));
  console.log("14_2_ASSERT_STARTER_ACTUAL",JSON.stringify({manifest:b.manifest,pc:hex(target),literalA0:hex(r(vm,"a0")),actualObservedBytes:Buffer.from(bytes).toString("hex"),normalExitMarker:finish(result)}));
 }finally{result.vm.free();}
});
