// Copyright © 2026 Christopher Snow
// The replacement 14.3 activity exercises only complete ordinary correct
// routines, on the existing explicit project build and pinned runtime.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {buildProject} from "../site/course/project-builder.js";
import {assets,factories,execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {observedBytes} from "../site/course/debugging.js";
import {withSavedRegisterSentinels} from "./fixtures/chapter14-own-array.js";

const base=new URL("../content/chapter-14/",import.meta.url);
const cfg=JSON.parse(await readFile(new URL("debug-statistics.json",base),"utf8"));
const script=await readFile(new URL("../site/course/user.ld",import.meta.url),"utf8");
const source=key=>readFile(new URL(cfg.projects[key].folder+"/lesson.s",base),"utf8");
const build=program=>buildProject({entry:"lesson.s",files:[{name:"lesson.s",source:program},{name:"user.ld",source:script}],buildOptions:cfg.assessmentProject.buildOptions},assets,factories);
const complete=program=>program.replace('.error "TODO: allocate aligned frame"','addi sp,sp,-16').replace('    .error "TODO: save outer return address"','.ifndef LAB_PICO2\n    sd ra,8(sp)\n.else\n    sw ra,8(sp)\n.endif').replace('.error "TODO: complete remaining-count loop branch"','bnez a1,loop').replace('    .error "TODO: restore outer return address"','.ifndef LAB_PICO2\n    ld ra,8(sp)\n.else\n    lw ra,8(sp)\n.endif').replace('.error "TODO: restore incoming stack pointer"','addi sp,sp,16');
const hex=n=>"0x"+n.toString(16),u=n=>BigInt.asUintN(64,n);
const sha=value=>createHash("sha256").update(value).digest("hex");
const bytes=xs=>xs.flatMap(x=>{const w=new Uint8Array(8);new DataView(w.buffer).setBigUint64(0,u(x),true);return [...w];});
const saved=[8,9,18,19,20,21,22,23,24,25,26,27];
const addr=(elf,name)=>{assert.ok(elf.symbols.has(name),name);return BigInt(elf.symbols.get(name).value);};
const before=0x1122334455667788n,after=0x7766554433221100n;
test("14.3 only own incomplete scaffold and explicitly revealed correct ordinary cases are active",async()=>{
 assert.deepEqual(Object.keys(cfg.projects).sort(),["repaired-empty","repaired-negative","repaired-one","repaired-starter","repaired-wrap","scaffold"]);
 const incomplete=await source("scaffold");
 assert.equal(cfg.projects.scaffold.revealOnly,false);
 assert.equal((incomplete.match(/\.error "TODO:/g)??[]).length,5);
 await assert.rejects(build(incomplete),/TODO: allocate aligned frame|TODO: save outer return address|TODO: complete remaining-count loop branch/);
 assert.equal(complete(incomplete),await source("repaired-starter"));
 const result=await build(complete(incomplete));
 assert.equal(result.project.artifact.files.find(f=>f.name==="lesson.s").sha256,sha(complete(incomplete)));
 assert.equal(result.project.artifact.files.find(f=>f.name==="user.ld").sha256,sha(script));
 assert.equal(result.project.artifact.elf.sha256,sha(result.elf));
});
test("14.3 ordinary corrected starter, one, zero, negative and wrap actually read bounded data and return through nested call",async()=>{
 const completed=complete(await source("scaffold"));
 for(const row of cfg.caseTable){
  const ordinary=row.id==="starter"?completed:await source("repaired-"+row.id);
  const program=withSavedRegisterSentinels(ordinary);
  const values=row.input.map(BigInt),expected=row.expected.map(BigInt);
  const built=await build(program),elf=readElf(built.elf);
  const stats=addr(elf,"stats"),identity=addr(elf,"identity"),write=addr(elf,"write_result"),inspect=addr(elf,"inspect_result");
  const base=addr(elf,"values"),end=addr(elf,"end_values"),out=addr(elf,"out");
  assert.equal(end-base,BigInt(values.length*8));assert.equal(base%8n,0n);assert.equal(out%8n,0n);
  assert.equal(addr(elf,"before"),base-8n);assert.equal(addr(elf,"after"),end);assert.equal(addr(elf,"out_before"),out-8n);assert.equal(addr(elf,"out_after"),out+24n);
  assert.equal(built.project.artifact.files.find(f=>f.name==="lesson.s").sha256,sha(program));
  assert.equal(built.project.artifact.files.find(f=>f.name==="user.ld").sha256,sha(script));
  assert.equal(built.project.artifact.elf.sha256,sha(built.elf));
  const linked=new Map(built.allInstructions.map(i=>[BigInt(i.address),i.text.replace(/\s+/g," ").trim()]));
  const result=execute(built.elf,{debugEntry:stats});assert.equal(result.paused,true);
  const vm=result.vm,reg=n=>vm.read_register(n),read=(a,n)=>observedBytes(vm,a,n);
  try{
   const sp=reg(2),outer=reg(1),prior=saved.map(reg);
   assert.equal(sp%16n,0n);assert.deepEqual(prior,Array.from({length:12},(_,i)=>BigInt(16+i)));
   assert.equal(reg(10),values.length?base:0n);assert.equal(reg(11),BigInt(values.length));assert.equal(reg(12),out);
   assert.deepEqual(read(base-8n,values.length*8+16),bytes([before,...values,after]));
   assert.deepEqual(read(out-8n,40),bytes([before,0n,0n,0n,after]));
   const loads=[],stores=[],branches=[];let nested=null,restored=false,frameSaved=false,returnSeen=false,steps=0;
   const step=()=>vm.run_cycles(1);
   assert.match(linked.get(stats),/^addi sp,sp,-16$/);
   step();assert.equal(vm.read_pc(),stats+4n);assert.equal(reg(2),sp-16n);
   assert.match(linked.get(vm.read_pc()),/^sd ra,8\(sp\)$/);
   step();assert.equal(vm.read_pc(),stats+8n);assert.deepEqual(read(sp-8n,8),bytes([outer]));frameSaved=true;
   while(vm.read_pc()!==outer){
    assert.ok(++steps<=400,"bounded ordinary correct routine");
    const pc=vm.read_pc(),instruction=linked.get(pc);assert.ok(instruction,"actual current linked instruction");
    if(/^ld t[02],0\(a0\)$/.test(instruction)){
      const address=reg(10);
      assert.ok(values.length>0&&address>=base&&address+8n<=end&&address%8n===0n);
      step();assert.equal(vm.read_pc(),pc+4n);
      const rd=instruction.startsWith("ld t2")?7:5,actual=reg(rd);
      assert.equal(actual,u(values[Number((address-base)/8n)]));loads.push({address:hex(address),pc:hex(pc),loaded:hex(actual)});continue;
    }
    if(/^bne a1,zero,/.test(instruction)||/^bnez a1,/.test(instruction)){
      const count=reg(11);step();const next=vm.read_pc();branches.push({pc:hex(pc),count:count.toString(),next:hex(next)});
      if(count===0n)assert.equal(next,write);continue;
    }
    if(pc===write){
      assert.match(instruction,/^jal ra,/);const next=pc+4n;
      step();assert.equal(vm.read_pc(),identity);assert.equal(reg(1),next);
      assert.deepEqual(read(sp-8n,8),bytes([outer]));
      assert.match(linked.get(identity),/^jalr zero,0\(ra\)$|^ret$/);
      step();assert.equal(vm.read_pc(),next);nested={pc:hex(pc),identity:hex(identity),return:hex(next),outer:hex(outer)};continue;
    }
    if(/^sd t[234],(?:0|8|16)\(a2\)$/.test(instruction)){
      const offset=BigInt(instruction.match(/,(\d+)\(/)[1]),address=reg(12)+offset;
      assert.ok([out,out+8n,out+16n].includes(address));step();assert.equal(vm.read_pc(),pc+4n);stores.push(hex(address));continue;
    }
    if(/^ld ra,8\(sp\)$/.test(instruction)){
      assert.equal(reg(2),sp-16n);assert.deepEqual(read(sp-8n,8),bytes([outer]));
      step();assert.equal(reg(1),outer);restored=true;continue;
    }
    if(/^addi sp,sp,16$/.test(instruction)){step();assert.equal(reg(2),sp);continue;}
    if(/^jalr zero,0\(ra\)$|^ret$/.test(instruction)){
      assert.equal(reg(1),outer);assert.equal(reg(2),sp);step();assert.equal(vm.read_pc(),outer);returnSeen=true;continue;
    }
    // Remaining exact ordinary instructions contain integer arithmetic and forward branches only.
    assert.match(instruction,/^(?:addi|mv|add|beqz?|bge|ble|bne|slt|blt) /);step();
   }
   assert.ok(frameSaved&&nested&&restored&&returnSeen);
   assert.equal(reg(2),sp);assert.equal(reg(1),outer);assert.deepEqual(saved.map(reg),prior);
   const distinct=[...new Set(loads.map(l=>l.address))];
   assert.deepEqual(distinct,values.map((_,i)=>hex(base+BigInt(i*8))));
   if(values.length){assert.equal(branches.at(-1)?.count,"0");assert.equal(branches.at(-1)?.next,hex(write));}else{assert.equal(loads.length,0);assert.equal(branches.length,0);}
   assert.deepEqual(stores,[out,out+8n,out+16n].map(hex));
   assert.deepEqual(read(base-8n,values.length*8+16),bytes([before,...values,after]));
   assert.deepEqual(read(out-8n,40),bytes([before,...expected,after]));
   assert.equal(vm.run_until_breakpoints(new BigUint64Array([inspect]),200),true);
   assert.deepEqual([8,9,18].map(n=>BigInt.asIntN(64,reg(n))),expected);
   console.log(JSON.stringify({case:row.id,source:sha(program),linker:sha(script),elf:sha(built.elf),entry:hex(stats),sp:hex(sp),savedSlot:hex(sp-8n),outer:hex(outer),actualReturn:hex(outer),nested,loads,branches,stores,literal:expected.map(String),guards:"unchanged",savedRegisters:"all twelve match"}));
  }finally{vm.free();}
 }
});
