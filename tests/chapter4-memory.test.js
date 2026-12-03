// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {build,execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {registerIndex} from "../site/course/model.js";
import {observedBytes} from "../site/course/debugging.js";
import * as cases from "./fixtures/chapter4-cases.js";
import {src,u,bytes,regs,sym,linePC,memory,step,trace,observe} from "./fixtures/chapter4-runtime.js";
test("4.1 actual linked addresses, both loads, edited data and wrong address",async()=>{
 const s=await src("addresses-and-values"),fault=await src("addresses-and-values-exercise");
 for(const [a,b] of [[42,-7],[99,-7],[42,42],[0,0],[-1,1],[17,-32],["9223372036854775807","-9223372036854775808"]]){
  for(const correct of [true,false]){
   const p=(correct?s:fault).replace(".dword 42",".dword "+a).replace(".dword -7",".dword "+b);
   await observe(p,"before_load",(vm,built)=>{const A=sym(built,"first"),B=sym(built,"second");
   assert.equal(B,A+8n);const T=correct?B:A;regs(vm,{t0:A,t1:T,t4:correct?8:0});
   step(vm);regs(vm,{t0:A,t1:T,t2:a});step(vm);regs(vm,{t0:A,t1:T,t2:a,t3:correct?b:a});assert.equal(vm.read_pc(),sym(built,"inspect_result"));});
  }
 }
});
test("4.2 separate editable declarations preserve linked data, instructions and addresses",async()=>{
 const source=await src("load-store-eight-bytes"),exercise=await src("load-store-eight-bytes-exercise");
 assert.equal(exercise,source);
 const old=source.replace("  .dword 0x0102030405060708\n  .dword 0x1122334455667788\n  .dword 0","    .dword 0x0102030405060708, 0x1122334455667788, 0");
 assert.notEqual(old,source);
 const a=await build(old,{kind:"program",language:"asm"}),b=await build(source,{kind:"program",language:"asm"});
 const ae=readElf(a.elf),be=readElf(b.elf);
 const sections=e=>e.sections.filter(s=>s.flags&2).map(s=>({name:s.name,address:s.address,size:s.size,bytes:[...e.bytes.slice(s.offset,s.offset+s.size)]}));
 assert.deepEqual(sections(be),sections(ae));
 assert.equal(sym(b,"lesson_data"),sym(a,"lesson_data"));
 const A=sym(b,"lesson_data"),data=be.sections.find(s=>s.name===".data");
 const offset=data.offset+Number(A)-data.address;
 assert.deepEqual([...be.bytes.slice(offset,offset+24)],[...bytes("0x0102030405060708"),...bytes("0x1122334455667788"),...bytes(0)]);
 for(const insn of ["ld t1, 8(t0)","sd t1, 16(t0)"]){
   assert.equal(linePC(b,source,insn),linePC(a,old,insn));
   assert.equal(source.split("\n").findIndex(l=>l.trim()===insn),old.split("\n").findIndex(l=>l.trim()===insn)+2);
 }
 console.log("LDST_FORMAT",JSON.stringify({base:"0x"+A.toString(16),bytes:[...be.bytes.slice(offset,offset+24)],ld:"0x"+linePC(b,source,"ld t1, 8(t0)").toString(16),sd:"0x"+linePC(b,source,"sd t1, 16(t0)").toString(16),loadableBytesIdentical:true}));
});
test("4.2 actual LD/SD steps, source and guard, signed offsets and fresh values",async()=>{
 const s=await src("load-store-eight-bytes");
 for(const d of ["0x1122334455667788","0xff","0x8000000000000001","0"]){
  for(const [prefix,ld,sd,offset] of [["","8(t0)","16(t0)",8],["    addi t0, t0, 8\n","0(t0)","8(t0)",8],["    addi t0, t0, 16\n","-8(t0)","0(t0)",8],["","0(t0)","16(t0)",0]]){
   const p=s.replace("0x1122334455667788",d).replace("    ld t1, 8(t0)\n    sd t1, 16(t0)",prefix+"    ld t1, "+ld+"\n    sd t1, "+sd);
   await observe(p,"line:ld t1, "+ld,(vm,b)=>{const A=sym(b,"lesson_data"),base=A+BigInt(prefix.includes("16")?16:prefix?8:0),original=[...bytes("0x0102030405060708"),...bytes(d),...bytes(0)],value=offset?d:"0x0102030405060708";
    regs(vm,{t0:base});memory(vm,A,original);step(vm);regs(vm,{t0:base,t1:value});memory(vm,A,original);
    assert.equal(vm.read_pc(),linePC(b,p,"sd t1, "+sd));step(vm);assert.equal(vm.read_pc(),linePC(b,p,"addi a0, x0, 0"));regs(vm,{t0:base,t1:value});memory(vm,A,[...original.slice(0,16),...bytes(value)]);
   });
  }
 }
});
test("4.3 actual signed/unsigned loads and all store-width snapshots",async()=>{
 const s=await src("memory-widths-and-endian");
 for(const [D,P,loads,scratch] of cases.widths){
  const p=s.replace("0x80ff807f8001ff80",D).replace("0x0123456789abcdef",P);
  await observe(p,"before_load",(vm,b)=>{const A=sym(b,"block"),guard=bytes("0x0badc0de55aa33cc"),before=[...bytes(D),...bytes("0x1122334455667788"),...bytes("0xfedcba9876543210"),...guard];
   assert.equal(sym(b,"scratch"),A+8n);assert.equal(sym(b,"guard"),A+24n);
   regs(vm,{t0:A,a2:P});memory(vm,A,before);
   loads.forEach((x,i)=>{step(vm);regs(vm,{["t"+(i+1)]:x,t0:A,a2:P});memory(vm,A,before);});step(vm);regs(vm,{s1:D});
   assert.equal(vm.read_pc(),sym(b,"before_store"));
   for(const [n,k] of [[1,8],[2,10],[4,12],[8,16]]){before.splice(k,n,...bytes(P).slice(0,n));step(vm);memory(vm,A,before);regs(vm,{t0:A,a2:P});}
   step(vm);step(vm);step(vm);assert.equal(vm.read_pc(),sym(b,"inspect_result"));regs(vm,{s2:scratch,s3:P,s4:"0x0badc0de55aa33cc"});
  });
 }
});
test("4.3 actual single wrong width/extension and whole faulty exercise distinguish cases",async()=>{
 const s=await src("memory-widths-and-endian"),f=await src("memory-widths-and-endian-exercise");
 for(const [op,wrong,register,correct] of [["lb t1","lbu t1","t1",-128],["lh t3","lhu t3","t3",-32767],["lw t5","lwu t5","t5",-2130739073]]){
  const p=s.replace(op,wrong);
  await observe(p,"line:"+p.split("\n").find(line=>line.trim().startsWith(wrong)).trim(),vm=>{step(vm);assert.notEqual(vm.read_register(registerIndex(register)),u(correct));});
 }
 for(const [old,replacement,n,k] of [["sb a2,8","sd a2,8",1,8],["sh a2,10","sb a2,10",2,10],["sw a2,12","sh a2,12",4,12],["sd a2,16","sw a2,16",8,16]]){
  const p=s.replace(old,replacement);
  await observe(p,"line:"+replacement+"(t0)",(vm,b)=>{const A=sym(b,"block"),before=observedBytes(vm,A,32),expected=[...before];expected.splice(k,n,...bytes("0x0123456789abcdef").slice(0,n));step(vm);assert.notDeepEqual(observedBytes(vm,A,32),expected);});
 }
 for(const [D,P,loads,scratch] of cases.widths.slice(1)){
  const p=f.replace("0x80ff807f8001ff80",D).replace("0x0123456789abcdef",P);
  await observe(p,"inspect_result",vm=>{assert.notEqual(vm.read_register(registerIndex("s2")),u(scratch));if(loads[0]<0)assert.notEqual(vm.read_register(registerIndex("t1")),u(loads[0]));});
 }
});
test("4.4 aligned LD and repaired guard trace",async()=>{
 const s=await src("alignment-and-target-behavior"),fault=await src("alignment-and-target-behavior-exercise");
 const data=Array.from({length:24},(_,i)=>i+1);
 for(const n of [0,8,16,8]){
  const p=s.replace("li t1, 8","li t1, "+n),b=await build(p,{kind:"program",language:"asm"});assert.equal(b.program,p);
  const A=sym(b,"bytes"),at=sym(b,"inspect_address"),end=sym(b,"inspect_result"),r=execute(b.elf,{debugEntry:at});
  assert.ok(r.paused);try{assert.equal(A%8n,0n);regs(r.vm,{t4:A+BigInt(n),t3:n%8,t2:-1});memory(r.vm,A,data);step(r.vm);
   assert.equal(r.vm.read_pc(),end);assert.deepEqual(bytes(r.vm.read_register(registerIndex("t2"))),data.slice(n,n+8));memory(r.vm,A,data);regs(r.vm,{t4:A+BigInt(n),t3:0});
  }finally{r.vm.free();}
 }
 for(const n of [0,8,16,4,12,1,-8,24]){
  const p=fault.replace("li t1, 4","li t1, "+n).replace("andi t6, t4, 3","andi t6, t4, 7");
  await observe(p,"_start",(vm,b)=>{const end=sym(b,"inspect_result"),ld=linePC(b,p,"ld t2, 0(t4)"),A=sym(b,"bytes");let reads=0;trace(vm,end,pc=>{if(pc===ld)reads++;});
   const valid=[0,8,16].includes(n);assert.equal(reads,valid?1:0);regs(vm,{t3:valid?1:0});assert.deepEqual(bytes(vm.read_register(registerIndex("t2"))),valid?data.slice(n,n+8):bytes(-1));memory(vm,A,data);
  });
 }
});
test("4.4 real inaccessible guest guard (complete visible source)",async()=>{
 const p=await src("alignment-and-target-behavior-guard"),b=await build(p,{kind:"program",language:"asm"});assert.equal(b.program,p);
 const A=sym(b,"lesson_data"),guard=A+64n;assert.equal(guard%4096n,0n);assert.equal(BigInt(Math.max(...b.segments.map(s=>s.address+s.memorySize))),guard);
 const r=execute(b.elf);assert.equal(r.paused,false);assert.match(r.output,/usertrap\(\)/);assert.match(r.output,/000000000000000d/);assert.ok(r.output.includes(guard.toString(16).padStart(16,"0")));console.log("guard",guard.toString(16),r.output.match(/usertrap[^\n]+|sepc[^\n]+/g));
});
