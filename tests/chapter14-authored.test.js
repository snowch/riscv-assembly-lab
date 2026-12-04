// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
const src=(name)=>readFile(new URL("../content/chapter-14/"+name,import.meta.url),"utf8");
const c=id=>src(id+".json").then(JSON.parse);
test("XIV independent scoped content has explicit current-source projects, blank practice and separate reveal",async()=>{
 for(const id of ["separate-caller","decode-trace","performance-explanation"]){
  const x=await c(id);assert.equal(x.module,"chapter-14");assert.match(x.integrationGate,/BLOCKED/);assert.ok(x.before.length&&x.experiment.task&&x.rubric.length);
  for(const project of Object.values(x.projects)){
   assert.deepEqual(project.files,project.exportFiles);assert.ok(project.files.includes(project.entry));
   for(const f of project.files){
    const s=await src(project.folder+"/"+f);assert.doesNotMatch(s,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.include|\.incbin/);
   }
   if(project.purpose?.includes("blank")){assert.equal(project.revealOnly,false);assert.equal(await src(project.folder+"/stats.s"),"");}
  }
 }
 const x=await c("separate-caller");assert.equal(x.projects.scaffold.revealOnly,false);assert.equal(await src("separate-caller-scaffold/stats.s"),"");assert.equal(x.projects.reference.revealOnly,true);
 for(const [key,project] of Object.entries(x.projects).filter(([name])=>name.endsWith("-practice"))){
  const reference=x.projects[key.slice(0,-9)];for(const f of project.files.filter(x=>x!=="stats.s"))assert.equal(await src(project.folder+"/"+f),await src(reference.folder+"/"+f));
 }
 const y=await c("performance-explanation"),z=await c("decode-trace");assert.deepEqual(y.projects.starter,z.projects.starter);assert.equal(y.conceptualModel.pipeline.referenceReveal.withForwarding.length,15);
});

test("14.1, 14.3 and 14.6 keep complete standalone sources, blanks and repair reveals",async()=>{
 for(const id of ["array-statistics","debug-statistics","port-statistics"]){
  const unit=await c(id);
  assert.equal(unit.module,"chapter-14");
  assert.match(unit.integrationGate,/BLOCKED/);
  for (const [label,project] of Object.entries(unit.projects)) {
   assert.deepEqual(project.files,project.exportFiles);
   const source=await src(project.folder+"/"+project.entry);
   assert.doesNotMatch(source,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.include|\.incbin/);
   if (label==="blank") {
    assert.equal(source,"");
    assert.equal(project.revealOnly,false);
    continue;
   }
   assert.match(source,/^_start:\n/m);
   assert.match(source,/^inspect_result:\n/m);
   assert.doesNotMatch(source,/li a1,\(end_values-values\)/);
   if (label.endsWith("empty")) {
    assert.match(source,/li a0,0\n    li a1,0\n    la a2,out/);
   } else {
    assert.match(source,/la a0,values\n    la t0,end_values\n    sub t0,t0,a0\n    srli a1,t0,3\n    la a2,out/);
   }
   assert.equal(project.revealOnly,id!=="debug-statistics"||label.startsWith("repaired-"));
   if(id==="debug-statistics"&&label==="scaffold")assert.equal((source.match(/\.error "TODO:/g)??[]).length,5);
  }
 }
});
