// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {assets,factories,execute} from "../tools/course-runner.js";
import {assembleProject,buildProject,inspectAssembledProject,linkProject,validateProject} from "../site/course/project-builder.js";
import {readElf} from "../site/course/elf.js";
import {observedBytes} from "../site/course/debugging.js";
import {files,folderSource,hash,compileProjects,segments,relocations,instruction} from "./fixtures/chapter6-project.js";

const explicit = (source, options={}) => ({
 entry:"start.s", files:Object.entries(source).map(([name,source])=>({name,source})),
 buildOptions:{march:"rv64gc",mabi:"lp64d",assemblerRelax:false,linkerRelax:false,
   linkerScript:"user.ld",...options},
});
const withDefaultScript = source => ({...source,"user.ld":assets.script});
const symbol=(built,name)=>BigInt(readElf(built.elf).symbols.get(name).value);
const observed = (built, checkpoint, check) => {
 const actual=execute(built.elf,{debugEntry:symbol(built,checkpoint)});
 assert.ok(actual.paused);
 try{assert.equal(actual.vm.read_pc(),symbol(built,checkpoint));check(actual.vm);}
 finally{actual.vm.free();}
};

test("6.1/6.2 shared project build-only captures actual ET_REL identity and named references",async()=>{
 const source=withDefaultScript(await files("directives-sections-symbols",["start.s","double.s"]));
 const input=explicit(source),snapshot=validateProject(input);
 assert.deepEqual(snapshot,input);
 const assembled=await assembleProject(input,assets,factories);
 const inspection=await inspectAssembledProject(assembled);
 assert.equal("elf" in inspection,false);
 assert.deepEqual(inspection.files, input.files.map(f=>({name:f.name,sha256:hash(f.source)})));
 assert.deepEqual(inspection.commands.map(c=>c.tool),["GNU as","GNU as"]);
 const old=await compileProjects(source);
 for(const o of inspection.objects){
  const bytes=old.objects[o.name];
  assert.equal(o.sha256,hash(bytes)); assert.equal(o.bytes,bytes.length);
  assert.equal(o.type,"ET_REL");assert.equal(o.machine,243);
  assert.deepEqual(o.relocations.map(r=>[r.section,r.offset,r.type,r.symbol.name||r.symbol.sectionName||"",r.symbol.sectionIndex,r.addend]),
    relocations(bytes).map(r=>[r.section,String(r.offset),r.type,r.symbol,r.symbolSection,String(r.addend)]));
 }
 const start=inspection.objects.find(o=>o.name==="start.o");
 assert.ok(start.sections.some(s=>s.name===".bss"&&s.type===8&&s.size==="8"));
 assert.ok(start.symbols.some(s=>s.name==="input"&&s.binding===0));
 assert.ok(start.symbols.some(s=>s.name==="double_value"&&s.sectionIndex===0));
 assert.ok(start.relocations.some(r=>r.section===".text"&&[18,19].includes(r.type)&&r.symbol.name==="double_value"));
 // Mutating the original input or returned inspection cannot change captured bytes.
 input.files[0].source="changed after assembly";input.buildOptions.linkerRelax=true;inspection.objects[0].sha256="changed";
 const built=await linkProject(assembled);
 assert.equal(built.project.artifact.files[0].sha256,hash(source["start.s"]));
 assert.equal(built.project.artifact.objects[0].sha256,hash(old.objects["start.o"]));
 assert.equal(built.project.artifact.elf.sha256,hash(built.elf));
 assert.equal(built.project.artifact.elf.type,2);
 assert.equal(built.project.artifact.elf.entry,String(symbol(built,"_start")));
 assert.ok(built.project.artifact.elf.symbols.some(s=>s.name==="scratch"&&s.sectionName===".bss"));
 assert.ok(built.disassembly.every(i=>i.sourceLine===null&&i.sourceFile===null));
 observed(built,"inspect_result",vm=>{assert.equal(vm.read_register(9),42n);assert.deepEqual(observedBytes(vm,symbol(built,"scratch"),8),[42,0,0,0,0,0,0,0]);});
});

test("6.4 shared relink uses one exact object capture, explicit options, real widths and return PC",async()=>{
 const source=withDefaultScript(await files("linker-relaxation",["start.s","increment.s"]));
 let assemblyCalls=0;
 const delegate={...factories,as:opts=>{assemblyCalls++;return factories.as(opts);}};
 const capture=await assembleProject(explicit(source),assets,delegate);
 const artifacts=[];
 for(const linkerRelax of [false,true]){
  const built=await linkProject(capture,{linkerRelax}),artifact=built.project.artifact;
  assert.equal(artifact.buildOptions.linkerRelax,linkerRelax);
  assert.equal(built.project.commands.at(-1).args[0],linkerRelax?"--relax":"--no-relax");
  assert.ok(artifact.objects[0].relocations.some(r=>r.section===".text"&&r.type===51));
  const P=symbol(built,"call_site"),R=symbol(built,"return_here"),F=symbol(built,"increment");
  assert.equal(R-P,linkerRelax?4n:8n);
  assert.equal(instruction(built.elf,P)&0x7f,linkerRelax?0x6f:0x17);
  observed(built,"call_site",vm=>{
   const sp=vm.read_register(2);vm.run_cycles(1);if(!linkerRelax)vm.run_cycles(1);
   assert.equal(vm.read_pc(),F);assert.equal(vm.read_register(1),R);
   vm.run_cycles(1);vm.run_cycles(1);assert.equal(vm.read_pc(),R);
   assert.equal(vm.read_register(2),sp);vm.run_cycles(1);assert.equal(vm.read_register(9),8n);
  });
  artifacts.push(artifact);
 }
 assert.equal(assemblyCalls,2);
 assert.deepEqual(artifacts[0].objects,artifacts[1].objects);
 assert.deepEqual(artifacts[0].files,artifacts[1].files);
 assert.notEqual(artifacts[0].elf.sha256,artifacts[1].elf.sha256);
});

test("6.6 shared visible linker script, exact two-file input and actual segments/memory",async()=>{
 const source=await files("linker-scripts-placement",["start.s","layout.ld"]);
 const exercise={...source,"layout.ld":await folderSource("linker-scripts-placement","layout-exercise.ld")};
 for(const [project,base] of [[source,0x12000n],[exercise,0x14000n]]){
  const built=await buildProject(explicit(project,{linkerScript:"layout.ld"}),assets,factories);
  assert.equal(built.project.linkerScript,project["layout.ld"]);
  assert.equal(built.project.commands.at(-1).args[3],"layout.ld");
  assert.deepEqual(built.project.objects.map(o=>o.name),["start.o"]);
  const artifact=built.project.artifact;
  assert.equal(artifact.files.find(f=>f.name==="layout.ld").sha256,hash(project["layout.ld"]));
  const load=artifact.elf.segments.filter(p=>p.type===1);
  assert.deepEqual(load.map(p=>[BigInt(p.vaddr),p.flags]),[[0x10000n,5],[base,6]]);
  assert.deepEqual(artifact.elf.segments,segments(built.elf).map(s=>({type:s.type,flags:s.flags,
    offset:String(s.offset),vaddr:String(s.vaddr),paddr:String(s.paddr),filesz:String(s.filesz),
    memsz:String(s.memsz),alignment:String(s.align)})));
  assert.equal(symbol(built,"buffer"),base+8n);
  observed(built,"before_store",vm=>{
   assert.equal(vm.read_register(5),base);assert.equal(vm.read_register(6),base+8n);
   assert.deepEqual(observedBytes(vm,base+8n,16),Array(16).fill(0));
   vm.run_cycles(1);assert.equal(vm.read_pc(),symbol(built,"inspect_result"));
   assert.deepEqual(observedBytes(vm,base+8n,16),[19,...Array(15).fill(0)]);
  });
 }
});

test("6.7 shared actual mixed C and assembly objects with explicit script",async()=>{
 const source=withDefaultScript(await files("mixed-project-repair",["start.s","calculate.c","add.s"]));
 const built=await buildProject(explicit(source),assets,factories);
 assert.deepEqual(built.project.artifact.objects.map(o=>o.name),["start.o","calculate.o","add.o"]);
 assert.ok(built.project.artifact.objects.find(o=>o.name==="calculate.o").symbols.some(s=>s.name==="add_pair"&&s.sectionIndex===0));
 observed(built,"inspect_result",vm=>assert.equal(vm.read_register(9),15n));
});

test("6.3 actual relocation records, linked pair and byte-identical explicit replay",async()=>{
 const source=withDefaultScript(await files("pc-relative-relocations",["start.s","data.s"]));
 const snapshot=explicit(source);
 const built=await buildProject(snapshot,assets,factories);
 const artifact=built.project.artifact,rel=artifact.objects.find(o=>o.name==="start.o").relocations.filter(r=>r.section===".text");
 assert.ok(rel.some(r=>r.offset==="0"&&r.type===23&&r.symbol.name==="item"));
 assert.ok(rel.some(r=>r.offset==="4"&&r.type===24&&r.symbol.name==="anchor"));
 const P=symbol(built,"anchor"),A=symbol(built,"item");
 const D=A-P,H=(D+2048n)>>12n,L=D-(H<<12n);
 const upper=instruction(built.elf,P),lower=instruction(built.elf,P+4n);
 assert.equal(upper&0x7f,0x17);assert.equal(lower&0x7f,0x13);
 assert.equal(BigInt.asIntN(20,BigInt(upper>>>12)),H);
 assert.equal(BigInt.asIntN(12,BigInt(lower>>>20)),L);
 observed(built,"anchor",vm=>{
  vm.run_cycles(1);assert.equal(vm.read_register(5),P+(H<<12n));
  vm.run_cycles(1);assert.equal(vm.read_register(5),A);
  vm.run_cycles(1);assert.equal(vm.read_register(9),37n);
 });
 const replay=await buildProject(JSON.parse(JSON.stringify(snapshot)),assets,factories);
 assert.deepEqual(replay.project.artifact,artifact);
 assert.deepEqual(replay.elf,built.elf);
});
