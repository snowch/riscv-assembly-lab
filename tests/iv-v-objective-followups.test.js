// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {build,execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {registerIndex} from "../site/course/model.js";
import {resolveBreakpoints,observedBytes} from "../site/course/debugging.js";
const dir=n=>new URL("../content/chapter-"+n+"/followup-objectives/",import.meta.url);
const src=(n,name)=>readFile(new URL(name,dir(n)),"utf8");
const f4=JSON.parse(await src(4,"manifest.json")).followups[0],f5=JSON.parse(await src(5,"manifest.json")).followups[0];
const sha=s=>createHash("sha256").update(s).digest("hex");
const r=(vm,n)=>vm.read_register(registerIndex(n));
const sym=(b,name)=>BigInt(readElf(b.elf).symbols.get(name).value);
const line=(b,s,index)=>resolveBreakpoints(b,{lines:[index+1]})[0];
const drain=(vm)=>{let s="";for(let c;(c=vm.get_output())!==0;)s+=String.fromCharCode(c);return s;};
function complete(vm,output){
 const command="workbench; echo __COURSE_DONE__\n";
 let normalized=output.replaceAll("\r",""),p=normalized.lastIndexOf(command);
 for(let i=0;i<1200;i++){
  const body=p<0?"":normalized.slice(p+command.length);
  const end=body.indexOf("__COURSE_DONE__");
  if(end>=0){
   assert.doesNotMatch(normalized,/usertrap\(\)/);
   const rawMarker=output.lastIndexOf("workbench; echo __COURSE_DONE__");
   const rawStart=output.indexOf("\n",rawMarker)+1;
   const rawEnd=output.indexOf("__COURSE_DONE__",rawStart);assert.ok(rawMarker>=0&&rawEnd>=rawStart);
   const raw=output.slice(rawStart,rawEnd),stdout=body.slice(0,end);
   assert.ok(raw===stdout||raw===stdout.replaceAll("\n","\r\n"),"only actual CRLF transport normalization allowed");
   return {stdout,raw};
  }
  vm.run_cycles(100000);output+=drain(vm);normalized=output.replaceAll("\r","");p=normalized.lastIndexOf(command);
 }
 throw Error("actual process did not finish");
}
async function countRun(source,n,expectedCount,expectedTotal,wrong=false){
 const s=source.replace("li t0,5","li t0,"+n),b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);
 const L=sym(b,"loop"),E=sym(b,"inspect_result"),result=execute(b.elf,{debugEntry:L});assert.ok(result.paused);
 const vm=result.vm;
 try{
  assert.equal(vm.read_pc(),L);const pcs=[],path=[];let adds=0;
  assert.equal(r(vm,"t0"),BigInt(n));assert.equal(r(vm,"t1"),0n);assert.equal(r(vm,"t2"),0n);
  while(vm.read_pc()!==E&&pcs.length<60){
   const pc=vm.read_pc();pcs.push(pc);const inst=readElf(b.elf),word=inst.view.getUint32(inst.offset(Number(pc)),true);
   assert.notEqual(word&127,3,"count-only no LD");assert.notEqual(word&127,0x23,"count-only no store");
   if(pc===L+4n){assert.equal(r(vm,"t1"),BigInt(adds));adds++;}
   vm.run_cycles(1);
   if(pc===L)path.push(vm.read_pc()===E?"stop":"body");
  }
  assert.equal(vm.read_pc(),E);assert.equal(adds,expectedCount);assert.deepEqual(path,[...Array(expectedCount).fill("body"),"stop"]);
  assert.equal(r(vm,"t0"),BigInt(n));assert.equal(r(vm,"t1"),BigInt(expectedCount));assert.equal(r(vm,"t2"),BigInt(expectedTotal));assert.equal(r(vm,"zero"),0n);
  assert.equal(complete(vm,result.output).stdout,"");
  console.log("IV4.5 actual",JSON.stringify({n,index:expectedCount,sum:expectedTotal,adds,path,wrong,pc:E.toString(16),sourceSHA256:sha(s),elfSHA256:sha(b.elf)}));
 }finally{vm.free();}
}
test("IV 4.5 exact exclusive old count cases and inclusive wrong/recovery actual traces",async()=>{
 const s=await src(4,f4.sourceFile),wrong=await src(4,f4.faults[0].sourceFile);
 for(const [n,total,index] of f4.cases)await countRun(s,+n,+index,+total);
 assert.equal(wrong,s.replace("bgeu t1,t0,inspect_result","bgtu t1,t0,inspect_result"));
 for(const n of [0,5]){await countRun(wrong,n,n+1,n*(n+1)/2,true);await countRun(s,n,n,n*(n-1)/2);}
});
async function helperRun(s,expected,writeCount,label){
 const b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);
 const start=sym(b,"_start"),announce=sym(b,"announce"),resultPC=sym(b,"inspect_result");
 const ret=line(b,s,s.split("\n").findIndex(x=>x.trim()==="ret"));
 const write=line(b,s,s.split("\n").findLastIndex(x=>x.trim()==="ecall"));
 assert.ok(ret&&write);const result=execute(b.elf,{debugEntry:start});assert.ok(result.paused);
 const vm=result.vm;
 try{
  assert.equal(vm.read_pc(),start);const initialSP=r(vm,"sp");vm.run_cycles(1);
  assert.equal(vm.read_pc(),announce);assert.equal(r(vm,"ra"),resultPC);
  let output=result.output;
  const until=at=>{for(let i=0;i<1200;i++){
   if(vm.read_pc()===at)return;
   const found=vm.run_until_breakpoints(new BigUint64Array([at]),100000);output+=drain(vm);
   if(found){assert.equal(vm.read_pc(),at);return;}
  }throw Error("actual breakpoint not reached");};
  until(write);assert.equal(r(vm,"a0"),1n);assert.equal(r(vm,"a2"),BigInt(writeCount));assert.equal(r(vm,"a7"),16n);assert.equal(r(vm,"ra"),resultPC);
  if(writeCount)assert.deepEqual(observedBytes(vm,r(vm,"a1"),writeCount),[...Buffer.from(expected)]);
  until(ret);assert.equal(r(vm,"a0"),BigInt(writeCount));assert.equal(r(vm,"ra"),resultPC);assert.equal(r(vm,"sp"),initialSP);
  vm.run_cycles(1);assert.equal(vm.read_pc(),resultPC);assert.equal(r(vm,"ra"),resultPC);assert.equal(r(vm,"a0"),BigInt(writeCount));assert.equal(r(vm,"sp"),initialSP);
  const {stdout,raw}=complete(vm,output);assert.equal(stdout,expected);
  console.log("V5.1 actual",JSON.stringify({label,sourceCount:writeCount,actualStdout:stdout,actualStdoutHex:Buffer.from(stdout).toString("hex"),rawSerialHex:Buffer.from(raw).toString("hex"),sourceSHA256:sha(s),elfSHA256:sha(b.elf),writeReturn:writeCount,jalPC:start.toString(16),helperPC:announce.toString(16),retPC:ret.toString(16),returnedPC:resultPC.toString(16),normalExit:true}));
 }finally{vm.free();}
}
test("V 5.1 actual helper JAL/RA, write returns, RET, exact stdout and complete repair",async()=>{
 for(const c of f5.cases)await helperRun(await src(5,c.sourceFile),c.expectedStdout,c.count,c.id);
 const wrong=await src(5,f5.faults[0].sourceFile),starter=await src(5,f5.sourceFile);
 assert.equal(wrong,starter.replace("li a2,10","li a2,9"));
 await helperRun(wrong,"Lab ready",9,"wrong-short-count");await helperRun(starter,"Lab ready\n",10,"repair");
});
test("explicit old exact count and 11-byte technical regression preserved; original IV/V untouched",async()=>{
 const source=JSON.parse(await readFile(new URL("../content/control-memory.json",import.meta.url)));
 const old=source.find(x=>x.id==="counting-up")||JSON.parse(await readFile(new URL("../content/state-arithmetic.json",import.meta.url))).find(x=>x.id==="counting-up");
 assert.ok(old);for(const c of old.challenge.cases){const fresh=f4.cases.find(x=>x[0]===c.inputs.t0);assert.deepEqual(fresh,[c.inputs.t0,c.expect.t2,c.expect.t1]);}
 const oldProgram=JSON.parse(await readFile(new URL("../content/c-xv6-appendices.json",import.meta.url))).find(x=>x.id==="complete-assembly-program");
 assert.equal(f5.cases.find(x=>x.technicalRegressionOnly).expectedStdout,oldProgram.expectedOutput);
 assert.equal(f4.unit,"4.5");assert.equal(f5.unit,"5.1");
});
