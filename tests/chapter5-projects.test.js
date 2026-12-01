// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {registerIndex} from "../site/course/model.js";
import {src,u,bytes,regs,sym,memory,step,trace} from "./fixtures/chapter5-runtime.js";
import {projectSource as file,objectProject} from "./fixtures/chapter5-project.js";
import * as cases from "./fixtures/chapter5-cases.js";
const r=(vm,name)=>vm.read_register(registerIndex(name));
const files=async(folder,names)=>Object.fromEntries(await Promise.all(names.map(async n=>[n,await file(folder,n)])));
const fixture=name=>readFile(new URL("./fixtures/"+name,import.meta.url),"utf8");
const packed=a=>a.flatMap(bytes);
const input=(p,a,b)=>p.replace("li a0,7","li a0,"+a).replace("li a1,5","li a1,"+b);
async function observeProject(project,callback,start="_start"){
 const b=await objectProject(project),at=sym(b,start),result=execute(b.elf,{debugEntry:at});assert.ok(result.paused);
 const vm=result.vm;try{assert.equal(vm.read_pc(),at);callback(vm,b);
  let out=result.output;for(let i=0;i<1200&&!out.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)out+=String.fromCharCode(c);}
  assert.match(out.replaceAll("\r",""),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(out,/usertrap\(\)/);
 }finally{vm.free();}
}
test("5.6 actual separate GNU/TinyCC objects, call boundaries and result in both directions",async()=>{
 for(const [folder,names,first,inner] of [["interop-c-calls-asm",["start.s","calculate.c","add.s"],"c_calculate","asm_add"],["interop-asm-calls-c",["start.s","add.c"],"c_add",null]]){
  const base=await files(folder,names);
  for(const [a,b,expected] of [[7,5,24],...cases.interop]){
   const p={...base,"start.s":input(base["start.s"],a,b)};
   await observeProject(p,(vm,built)=>{
    const S=r(vm,"sp"),end=sym(built,"inspect_result"),F=sym(built,first),I=inner?sym(built,inner):null;
    assert.equal(readElf(built.objects["start.o"]).symbols.get(first).section,0);
    assert.ok(readElf(built.objects[first==="c_calculate"?"calculate.o":"add.o"]).symbols.get(first).section);
    let seen=0,returnPC=null,innerReturn=null,seenReturned=0;
    trace(vm,end,pc=>{
     if(pc===F){regs(vm,{a0:a,a1:b,sp:S});returnPC=r(vm,"ra");seen++;}
     if(I!==null&&pc===I){regs(vm,{a0:a,a1:b});assert.equal(r(vm,"sp")%16n,0n);innerReturn=r(vm,"ra");seen++;}
     if(innerReturn!==null&&pc===innerReturn){regs(vm,{a0:a+b});seenReturned++;}
     if(returnPC!==null&&pc===returnPC){regs(vm,{a0:inner?expected:a+b,sp:S});seenReturned++;}
    });
    assert.equal(seen,inner?2:1);assert.equal(seenReturned,seen);regs(vm,{s1:expected,sp:S});
   });
  }
  const faulty={...base};
  if(inner)faulty["add.s"]=await file(folder,"add-exercise.s");else faulty["add.c"]=await file(folder,"add-exercise.c");
  await observeProject(faulty,(vm)=>regs(vm,{s1:4}),"inspect_result");
 }
 const b=await files("interop-asm-calls-c",["start.s","add.c"]);
 await assert.rejects(objectProject({...b,"start.s":b["start.s"].replace("call c_add","call c_missing")}),/undefined reference.*c_missing/);
});
test("5.7 exact unmodified project reports real missing compiler-generated support symbol",async()=>{
 const p=await files("aggregate-layout",["start.s","record.c"]);
 // On the current pinned artifacts, compiling succeeds and link fails. This
 // bounded qualification evidence does not qualify the lesson. A repaired tool
 // or architect-approved explicit project needs a new successful ABI gate.
 await assert.rejects(objectProject(p),/undefined reference.*memset/);
});
const aggregateInputs=(s,tag,reading,total,x,y)=>s.replace(".byte 7",".byte "+tag).replace(".word -12",".word "+reading).replace(".dword 100",".dword "+total).replace("li a0,3","li a0,"+x).replace("li a1,9","li a1,"+y);
test("5.7 technical-only explicit memset object isolates actual aggregate ABI from missing-symbol blocker",async()=>{
 const original=await files("aggregate-layout",["start.s","record.c"]),support=await fixture("chapter5-memset-qualification.s");
 for(const [tag,reading,total,x,y,score,nx,ny] of [[7,-12,100,3,9,95,4,8],...cases.aggregate]){
  const p={...original,"start.s":aggregateInputs(original["start.s"],tag,reading,total,x,y),"memset.s":support};
  await observeProject(p,(vm,b)=>{
   const S=r(vm,"sp"),R=sym(b,"record"),F=sym(b,"record_score"),L=sym(b,"record_layout"),P=sym(b,"pair_shift"),end=sym(b,"inspect_result"),resultRegisters=new Map(),seen=new Set();
   trace(vm,end,pc=>{
    if(pc===F){regs(vm,{a0:R,sp:S});memory(vm,R,[tag,0,0,0,...bytes(reading).slice(0,4),...bytes(total)]);resultRegisters.set(r(vm,"ra"),{a0:score});seen.add("score");}
    if(pc===L){regs(vm,{sp:S});resultRegisters.set(r(vm,"ra"),{a0:160408});seen.add("layout");}
    if(pc===P){regs(vm,{a0:x,a1:y,sp:S});resultRegisters.set(r(vm,"ra"),{a0:nx,a1:ny});seen.add("pair");}
    if(resultRegisters.has(pc)){regs(vm,{...resultRegisters.get(pc),sp:S});resultRegisters.delete(pc);}
   });
   assert.equal(seen.size,3);assert.equal(resultRegisters.size,0);regs(vm,{s1:score,s2:160408,s3:nx,s4:ny,sp:S});memory(vm,R,[tag,0,0,0,...bytes(reading).slice(0,4),...bytes(total)]);
  });
 }
 const bad={...original,"record.c":await file("aggregate-layout","record-exercise.c"),"memset.s":support};
 await observeProject(bad,(vm)=>regs(vm,{s1:119,s2:160408,s3:4,s4:10}),"inspect_result");
});
const statsInputs=(s,a,n1,n2)=>s.replace("array: .dword 7,-3,12,0","array: .dword "+a.join(",")).replace("li a1,4\n    la a2,out1","li a1,"+n1+"\n    la a2,out1").replace("li a1,1\n    la a2,out2","li a1,"+n2+"\n    la a2,out2");
test("5.8 actual linked separate stats object, two distinct caller returns and fresh cases",async()=>{
 const start=await file("stats-library","start.s"),stats=await file("stats-library","stats-reference.s");
 for(const [a,n1,n2,s1,s2,out1,out2] of [[[7,-3,12,0],4,1,16,7,[-3,12,1],[7,7,1]],...cases.stats]){
  const p={"start.s":statsInputs(start,a,n1,n2),"stats.s":stats};
  await observeProject(p,(vm,b)=>{
   const S=r(vm,"sp"),A=sym(b,"array"),F=sym(b,"stats"),R1=sym(b,"return1"),R2=sym(b,"return2"),D1=sym(b,"out1"),D2=sym(b,"out2"),end=sym(b,"inspect_result");
   assert.notEqual(R1,R2);let entries=[],returns=[],reads=[[],[]],writes=[[],[]];const loop=sym(b,"loop"),done=sym(b,"done");
   trace(vm,end,pc=>{
    if(pc===F){const i=entries.length;regs(vm,{a0:A,a1:i?n2:n1,a2:i?D2:D1,sp:S,ra:i?R2:R1,s0:S,s1:99});entries.push(r(vm,"ra"));}
    if(pc===F+20n||pc===loop+4n)reads[entries.length-1].push(r(vm,"a0"));
    if(pc===done||pc===done+4n||pc===done+8n)writes[entries.length-1].push(r(vm,"a2")+(pc-done)*2n);
    if(pc===R1||pc===R2){regs(vm,{a0:pc===R1?s1:s2,sp:S,s0:S,s1:99});returns.push(pc);}
   });
   assert.deepEqual(entries,[R1,R2]);assert.deepEqual(returns,[R1,R2]);for(const [i,n] of [n1,n2].entries()){assert.deepEqual(reads[i],n?[A,...Array.from({length:n},(_,j)=>A+BigInt(j*8))]:[]);const D=i?D2:D1;assert.deepEqual(writes[i],[D,D+8n,D+16n]);}regs(vm,{s2:s1,s3:s2,s1:99,s4:0,s0:S,sp:S});memory(vm,A,packed(a));memory(vm,D1,packed(out1));memory(vm,D2,packed(out2));memory(vm,sym(b,"guard_left"),bytes(0x1234));memory(vm,sym(b,"guard_right"),bytes(0x5678));
  });
 }
 await observeProject({"start.s":start,"stats.s":await file("stats-library","stats.s")},(vm,b)=>{regs(vm,{s2:0,s3:0,s4:0,s1:99});memory(vm,sym(b,"out1"),packed([0,0,0]));},"inspect_result");
});
test("5.8 independent explicitly disclosed ABI caller verifies every s register and both returns",async()=>{
 const start=await fixture("chapter5-stats-abi-caller.s"),stats=await file("stats-library","stats-reference.s");
 const sentinels=Object.fromEntries(Array.from({length:12},(_,i)=>["s"+i,90+i]));
 for(const [a,n1,n2,s1,s2,out1,out2] of cases.stats){
  const p={"start.s":statsInputs(start,a,n1,n2),"stats.s":stats};
  await observeProject(p,(vm,b)=>{
   const S=r(vm,"sp"),F=sym(b,"stats"),R1=sym(b,"return1"),R2=sym(b,"return2"),end=sym(b,"inspect_result");let entries=[],returns=[];
   trace(vm,end,pc=>{if(pc===F){regs(vm,{...sentinels,sp:S});entries.push(r(vm,"ra"));}if(pc===R1||pc===R2){regs(vm,{...sentinels,sp:S,a0:pc===R1?s1:s2});returns.push(pc);}});
   assert.deepEqual(entries,[R1,R2]);assert.deepEqual(returns,[R1,R2]);regs(vm,{...sentinels,sp:S});memory(vm,sym(b,"initial_sp"),bytes(S));memory(vm,sym(b,"sum1"),bytes(s1));memory(vm,sym(b,"sum2"),bytes(s2));memory(vm,sym(b,"out1"),packed(out1));memory(vm,sym(b,"out2"),packed(out2));memory(vm,sym(b,"guard_left"),bytes(0x1234));memory(vm,sym(b,"guard_right"),bytes(0x5678));
  });
 }
 const p={"start.s":start,"stats.s":stats.replace("    mv a0,t0","    li s11,42\n    mv a0,t0")};
 await observeProject(p,(vm)=>{regs(vm,{s11:42});assert.notEqual(r(vm,"s11"),101n);},"inspect_result");
 // Missing return loops at its actual PC; bounded real steps, no guessed fault.
 const bad={"start.s":start,"stats.s":stats.replace("    ret","lost_return:\n    j lost_return")},b=await objectProject(bad),loop=sym(b,"lost_return"), result=execute(b.elf,{debugEntry:loop});assert.ok(result.paused);
 try{for(let i=0;i<8;i++){step(result.vm);assert.equal(result.vm.read_pc(),loop);}}finally{result.vm.free();}
});
