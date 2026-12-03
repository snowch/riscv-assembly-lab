// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtemp,rm,writeFile,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execute} from "../tools/course-runner.js";
import {registerIndex} from "../site/course/model.js";
import {readElf} from "../site/course/elf.js";
import {regs,trace} from "./fixtures/chapter6-runtime.js";
import {files,folderSource,buildProject,compileProjects,linkObjects,symbol,hash,defaultScript} from "./fixtures/chapter6-project.js";
import * as C from "./fixtures/chapter6-cases.js";
const r=(vm,n)=>vm.read_register(registerIndex(n));
const replaceInputs=(s,a,b)=>s.replace(/li a0,-?\d+/,"li a0,"+a).replace(/li a1,-?\d+/,"li a1,"+b);
async function run(b,a,bv,result,inner=a+bv){
 const at=symbol(b,"_start"),run=execute(b.elf,{debugEntry:at});assert.ok(run.paused);
 const vm=run.vm;try{
  const S=r(vm,"sp"),f=symbol(b,"calculate"),g=symbol(b,"add_pair"),end=symbol(b,"inspect_result"),expected=new Map();let seen=[];
  trace(vm,end,pc=>{
   if(pc===f||pc===g){regs(vm,{a0:a,a1:bv});assert.equal(r(vm,"sp")%16n,0n);seen.push(pc);expected.set(r(vm,"ra"),pc===f?result:inner);}
   if(expected.has(pc)){regs(vm,{a0:expected.get(pc)});expected.delete(pc);}
  });
  assert.deepEqual(seen,[f,g]);assert.equal(expected.size,0);regs(vm,{s1:result,sp:S});
  let out=run.output;for(let i=0;i<1200&&!out.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)out+=String.fromCharCode(c);}
  assert.match(out.replaceAll("\r",""),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(out,/usertrap\(\)/);
 }finally{vm.free();}
}
test("6.7 actual three object linkage, C and assembly call boundaries, both distinct faults and fresh cases",async()=>{
 const p=await files("mixed-project-repair",["start.s","calculate.c","add.s"]);
 const bad={...p,"calculate.c":await folderSource("mixed-project-repair","calculate-exercise.c")},o=await compileProjects(bad);
 assert.equal(readElf(o.objects["calculate.o"]).symbols.get("add_missing").section,0);await assert.rejects(linkObjects(o.objects),/undefined reference.*add_missing/);
 const semantic={...p,"add.s":await folderSource("mixed-project-repair","add-exercise.s")},badResult=await buildProject(semantic);await run(badResult,7,5,5,2);
 for(const [a,bv,result] of C.mixed){
  const built=await buildProject({...p,"start.s":replaceInputs(p["start.s"],a,bv)});assert.deepEqual(Object.keys(built.objects),["start.o","calculate.o","add.o"]);
  assert.equal(readElf(built.objects["start.o"]).symbols.get("calculate").section,0);
  assert.equal(readElf(built.objects["calculate.o"]).symbols.get("add_pair").section,0);
  assert.ok(readElf(built.objects["add.o"]).symbols.get("add_pair").section);await run(built,a,bv,result);
 }
});
test("6.8 exact visible files/options export and import rebuild with matching hashes and actual execution",async()=>{
 const p=await files("rebuild-exported-source",["start.s","calculate.c","add.s"]),edited={...p,"start.s":await folderSource("rebuild-exported-source","start-exercise.s"),"calculate.c":await folderSource("rebuild-exported-source","calculate-exercise.c")};
 const directory=await mkdtemp(join(tmpdir(),"riscv6-export-"));
 try{
  for(const [a,bv,result] of C.exported){
   const project={...edited,"start.s":replaceInputs(edited["start.s"],a,bv)},first=await buildProject(project);
   // Explicit test export, not the learner UI feature: exact text, script,
   // manifest and actual object/ELF bytes. No source reconstruction.
   for(const [n,s] of Object.entries(project))await writeFile(join(directory,n),s);
   await writeFile(join(directory,"user.ld"),defaultScript);
   for(const [n,b] of Object.entries(first.objects))await writeFile(join(directory,n),b);
   await writeFile(join(directory,"project.elf"),first.elf);
   await writeFile(join(directory,"manifest.json"),JSON.stringify({hashes:first.manifest,commands:first.commands},null,2));
   const manifest=JSON.parse(await readFile(join(directory,"manifest.json"),"utf8")),imported={};
   for(const [name,expected] of Object.entries(manifest.hashes.files)){const text=await readFile(join(directory,name),"utf8");assert.equal(hash(text),expected);imported[name]=text;}
   const script=await readFile(join(directory,manifest.hashes.scriptName),"utf8");assert.equal(hash(script),manifest.hashes.scriptHash);
   for(const [n,expected] of Object.entries(manifest.hashes.objects))assert.equal(hash(await readFile(join(directory,n))),expected);
   assert.equal(hash(await readFile(join(directory,"project.elf"))),manifest.hashes.elf);
   const replay=await buildProject(imported,{script,relax:manifest.hashes.relax,assemblerRelax:manifest.hashes.assemblerRelax});
   assert.deepEqual(replay.manifest.files,manifest.hashes.files);assert.equal(replay.manifest.scriptHash,manifest.hashes.scriptHash);
   assert.deepEqual(replay.commands,manifest.commands);await run(replay,a,bv,result);
  }
  const broken={...edited,"start.s":edited["start.s"].replace("call calculate","call calculate_missing")};await assert.rejects(buildProject(broken),/undefined reference.*calculate_missing/);
  const repaired=await buildProject(edited);await run(repaired,9,4,18);
 }finally{await rm(directory,{recursive:true,force:true});}
});
