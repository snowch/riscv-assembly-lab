// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {readFile,mkdtemp,rm,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {tmpdir} from "node:os";
import {join} from "node:path";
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
test("5.7 historical two-file omission is a real technical link diagnostic",async()=>{
 const p=await files("aggregate-layout",["start.s","record.c"]);
 // Retain the historical two-file omission diagnostic, not a required learner failure.
 // The approved worked and exercise projects include explicit memset.s.
 await assert.rejects(objectProject(p),/undefined reference.*memset/);
});
const aggregateInputs=(s,tag,reading,total,x,y)=>s.replace(".byte 7",".byte "+tag).replace(".word -12",".word "+reading).replace(".dword 100",".dword "+total).replace("li a0,3","li a0,"+x).replace("li a1,9","li a1,"+y);
test("5.7 exact approved three visible objects and genuine layout/aggregate call boundaries",async()=>{
 const original=await files("aggregate-layout",["start.s","record.c","memset.s"]);
 for(const [tag,reading,total,x,y,score,nx,ny] of [[7,-12,100,3,9,95,4,8],...cases.aggregate]){
  const p={...original,"start.s":aggregateInputs(original["start.s"],tag,reading,total,x,y)};
  await observeProject(p,(vm,b)=>{
   assert.deepEqual(Object.keys(b.objects),["start.o","record.o","memset.o"]);
   assert.equal(readElf(b.objects["record.o"]).symbols.get("memset").section,0);
   assert.ok(readElf(b.objects["memset.o"]).symbols.get("memset").section);
   const S=r(vm,"sp"),R=sym(b,"record"),F=sym(b,"record_score"),L=sym(b,"record_layout"),P=sym(b,"pair_shift"),M=sym(b,"memset"),end=sym(b,"inspect_result"),resultRegisters=new Map(),seen=new Set();let supportEntry=null;
   trace(vm,end,pc=>{
    if(pc===F){regs(vm,{a0:R,sp:S});memory(vm,R,[tag,0,0,0,...bytes(reading).slice(0,4),...bytes(total)]);resultRegisters.set(r(vm,"ra"),{a0:score});seen.add("score");}
    if(pc===L){regs(vm,{sp:S});resultRegisters.set(r(vm,"ra"),{a0:160408});seen.add("layout");}
    if(pc===P){regs(vm,{a0:x,a1:y,sp:S});resultRegisters.set(r(vm,"ra"),{a0:nx,a1:ny});seen.add("pair");}
    if(pc===M){assert.equal(r(vm,"sp")%16n,0n);supportEntry={pointer:r(vm,"a0"),ra:r(vm,"ra"),sp:r(vm,"sp")};seen.add("memset");}
    if(supportEntry&&pc===supportEntry.ra){regs(vm,{a0:supportEntry.pointer,sp:supportEntry.sp});supportEntry=null;}
    if(resultRegisters.has(pc)){regs(vm,{...resultRegisters.get(pc),sp:S});resultRegisters.delete(pc);}
   });
   assert.equal(seen.size,4);assert.equal(supportEntry,null);assert.equal(resultRegisters.size,0);regs(vm,{s1:score,s2:160408,s3:nx,s4:ny,sp:S});memory(vm,R,[tag,0,0,0,...bytes(reading).slice(0,4),...bytes(total)]);
  });
 }
 const bad={...original,"record.c":await file("aggregate-layout","record-exercise.c")};
 await observeProject(bad,(vm)=>regs(vm,{s1:119,s2:160408,s3:4,s4:10}),"inspect_result");
});
test("5.7 approved support ABI: count 0,1,3, low byte, guards, return pointer and all saved registers",async()=>{
 const start=await fixture("chapter5-memset-abi-caller.s"),support=await file("aggregate-layout","memset.s");
 const sentinels=Object.fromEntries(Array.from({length:12},(_,i)=>["s"+i,90+i]));
 for(const count of [0,1,3]){
  const p={"start.s":start.replace("li a2,3","li a2,"+count),"memset.s":support};
  await observeProject(p,(vm,b)=>{
   const S=r(vm,"sp"),A=sym(b,"buffer"),M=sym(b,"memset"),R=sym(b,"return_here"),loop=sym(b,"memset_loop");const writes=[];
   trace(vm,R,pc=>{
    if(pc===M){regs(vm,{a0:A,a1:0x1a5,a2:count,ra:R,sp:S,...sentinels});memory(vm,A,[0x11,0x22,0x33]);}
    if(pc===loop){writes.push(r(vm,"t0"));regs(vm,{a1:0x1a5,sp:S,...sentinels});}
   });
   assert.deepEqual(writes,Array.from({length:count},(_,i)=>A+BigInt(i)));
   regs(vm,{a0:A,sp:S,...sentinels});memory(vm,A,[...Array(count).fill(0xa5),...[0x11,0x22,0x33].slice(count)]);
   memory(vm,sym(b,"guard_left"),[0xcc]);memory(vm,sym(b,"guard_right"),[0xcc]);
  });
 }
});
test("5.7 explicit authored export/import file manifest keeps the support source in worked and exercise",async()=>{
 const directory=await mkdtemp(join(tmpdir(),"riscv5-export-"));
 const config=JSON.parse(await readFile(new URL("../content/chapter-5/aggregate-layout-abi.json",import.meta.url),"utf8")).projects.a;
 const sha=s=>createHash("sha256").update(s).digest("hex");
 try{
  for(const exercise of [false,true]){
   const project=Object.fromEntries(await Promise.all(config.files.map(async name=>[name,await file(config.folder,exercise?(config.exerciseReplacements[name]??name):name)])));
   const manifest=Object.fromEntries(config.exportFiles.map(name=>[name,sha(project[name])]));
   for(const name of config.exportFiles)await writeFile(join(directory,name),project[name]);
   await writeFile(join(directory,"manifest.json"),JSON.stringify(manifest));
   const imported=Object.fromEntries(await Promise.all(Object.keys(JSON.parse(await readFile(join(directory,"manifest.json"),"utf8"))).map(async name=>[name,await readFile(join(directory,name),"utf8")])));
   assert.deepEqual(Object.keys(imported),config.files);
   assert.deepEqual(Object.fromEntries(Object.entries(imported).map(([name,source])=>[name,sha(source)])),manifest);
   assert.equal(imported["memset.s"],await file(config.folder,"memset.s"));
   const expected=exercise?{s1:119,s2:160408,s3:4,s4:10}:{s1:95,s2:160408,s3:4,s4:8};
   await observeProject(imported,(vm,b)=>{assert.deepEqual(b.files,imported);regs(vm,expected);},"inspect_result");
  }
 }finally{await rm(directory,{recursive:true,force:true});}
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
