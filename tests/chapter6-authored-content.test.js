// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import * as C from "./fixtures/chapter6-cases.js";
const ids=["directives-sections-symbols","object-unresolved-symbols","pc-relative-relocations","linker-relaxation","elf-headers-segments","linker-scripts-placement","mixed-project-repair","rebuild-exported-source"];
const content=name=>readFile(new URL("../content/chapter-6/"+name,import.meta.url),"utf8");
const config=async id=>JSON.parse(await content(id+".json"));
const rows=xs=>xs.map(row=>row.map(String));
for(const id of ids)test(id+" complete authored project files, explicit options and distinct drafts",async()=>{
 const c=await config(id);assert.equal(c.id,id);assert.equal(c.module,"chapter-6");assert.equal(c.kind,"program");assert.equal(c.foldSource,true);assert.ok(c.observe.includes(c.result));assert.ok(c.before.length&&c.firstRun&&c.firstObservation&&c.explanation.length&&c.experiment.task);
 for(const p of Object.values(c.projects)){
  assert.ok(p.files.includes(p.entry));assert.equal(p.options.march,"rv64gc");assert.equal(p.options.mabi,"lp64d");assert.equal(typeof p.options.assemblerRelax,"boolean");assert.equal(typeof p.options.linkerRelax,"boolean");assert.ok(p.options.linkerScript);
  const full=await content(p.folder+"/"+p.entry);assert.match(full,/^\.option norvc$/m);assert.match(full,/^_start:$/m);assert.match(full,/^inspect_result:$/m);assert.match(full,/^    ecall$/m);
  for(const n of [...p.files,...Object.values(p.drafts).flatMap(Object.values)]){
   const s=await content(p.folder+"/"+n);assert.ok(s.length);assert.doesNotMatch(s,/__COURSE_(?:DONE|STATE)__|RVLAB_STATE|\.incbin|\.include/);
  }
 }
 assert.doesNotMatch(JSON.stringify(c),/mermaid/i);assert.ok(c.projectCases.rows.every(r=>r.length===c.projectCases.columns.length));
});
test("authored fresh tables agree with tests, three shared unit pairs remain distinct standalone sources",async()=>{
 for(const [i,expected] of [C.doubling.slice(1),C.triple,C.relocation,C.decrement,C.scratch,C.script,C.mixed.slice(1),C.exported].entries())assert.deepEqual((await config(ids[i])).projectCases.rows,rows(expected));
 for(const n of ["start.s","double.s"]){assert.equal(await content("directives-sections-symbols/"+n),await content("object-unresolved-symbols/"+n));assert.equal(await content("directives-sections-symbols/"+n),await content("elf-headers-segments/"+n));}
 for(const n of ["start.s","calculate.c","add.s"])assert.equal(await content("mixed-project-repair/"+n),await content("rebuild-exported-source/"+n));
 assert.match(await content("linker-relaxation/start.s"),/\.option relax/);
 assert.match(await content("linker-relaxation/start-norelax.s"),/\.option norelax/);
 assert.ok((await config("linker-relaxation")).projects.a.options.linkerRelaxVariants.includes(true));
 assert.match(await content("linker-scripts-placement/layout.ld"),/\. = 0x12000/);
 assert.match(await content("linker-scripts-placement/layout-exercise.ld"),/\. = 0x14000/);
});
test("6.7 secondary counted C loop is a distinct, complete two-file activity and keeps primary project cases",async()=>{
 const config7=await config("mixed-project-repair"),secondary=config7.secondaryActivity,loop=config7.projects[secondary.project];
 assert.deepEqual(loop.files,["start.s","counted.c"]);assert.equal(Object.keys(config7.projects.a.files).length,3);
 assert.deepEqual(secondary.workedCases.rows,rows(C.countedLoop));assert.deepEqual(secondary.exerciseCases.rows,rows(C.countedSum));
 assert.match(await content(loop.folder+"/counted.c"),/i < a/);
 assert.match(await content(loop.folder+"/counted-exercise.c"),/i = 0; i < a; i\+\+\) total \+= i/);
 assert.match(await content(loop.folder+"/counted-reference.c"),/i = 1; i <= a; i\+\+\) total \+= i/);
 assert.match(secondary.before,/Complete the three-object repair first/);
 assert.match(secondary.gate,/no route creation or activation/);
});

test("6.7 saturation policy supplements rather than replaces existing primary and counted-loop projects",async()=>{
 const config7=await config("mixed-project-repair");
 const secondary=config7.secondaryActivities.saturationPolicy,project=config7.projects[secondary.project];
 const manifest=JSON.parse(await content(secondary.manifestFile));
 assert.deepEqual(project.files,["start.s","policy.c"]);
 assert.deepEqual(project.files,manifest.exportFiles);
 assert.equal(project.entry,manifest.entry);
 assert.equal(project.drafts.exercise["policy.c"],"policy-exercise.c");
 assert.deepEqual(secondary.workedCases.rows,manifest.cases);
 assert.deepEqual(secondary.exerciseCases.rows,manifest.discriminatingRepairCases.map(r=>[...r.inputs,...r.wrong,...r.repaired]));
 assert.deepEqual(config7.projects.a.files,["start.s","calculate.c","add.s"]);
 assert.equal(config7.secondaryActivity.project,"countedLoop");
 assert.match(secondary.before,/mixed-link and counted-loop activities first/);
 assert.match(secondary.gate,/No new route or activation/);
 const source=await content(project.folder+"/start.s");
 assert.match(source,/li s2,0xffffffffffffffff/);
 assert.match(source,/call sat_add[\s\S]*call sat_inc[\s\S]*inspect_result:/);
});
