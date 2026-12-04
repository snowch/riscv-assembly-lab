// Copyright © 2026 Christopher Snow
// Authored 14.1 copy/contract and ordinary numeric vectors only. No guest access.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
const source=name=>readFile(new URL("../content/chapter-14/"+name,import.meta.url),"utf8");
const lesson=JSON.parse(await source("array-statistics.json"));

test("14.1 authored blank contract and data-only specification do not populate the editor or disclose implementation",async()=>{
 const context=lesson.before.join("\n"),blank=lesson.projects.blank;
 assert.match(context,/Visit all n array elements, without reading outside the array\. For n=0, do not read the input pointer\./);
 assert.doesNotMatch(context,/read exactly n elements|n\+1|load instructions|first element again/i);
 for(const text of ["stats(a0=input pointer,a1=count,a2=output pointer)","0..64","signed 64-bit","min at byte offset 0, max at 8, and sum at 16","sum modulo 2^64","min=max=sum=0","Preserve sp and s0–s11"])assert.ok(context.includes(text),text);
 assert.deepEqual(lesson.blankTaskContract.requiredSymbols,["values","end_values","out","inspect_result"]);
 assert.equal(lesson.blankTaskContract.placement,"before-or-immediately-adjacent-to-editor");
 assert.equal(await source(blank.folder+"/"+blank.entry),"");assert.equal(blank.revealOnly,false);
 const reference=lesson.projects.starter,complete=await source(reference.folder+"/"+reference.entry);
 const data=lesson.blankTaskContract.dataSpecification.source;
 assert.equal(data,complete.slice(complete.indexOf(".data\n"),complete.indexOf(".text\n")));
 const lines=data.trimEnd().split("\n");
 assert.ok(lines.every(line=>/^(?:\.data|\.balign 8|[a-z_]+:)(?:$| \.dword [0-9a-fx,\-]+$)/.test(line)));
 assert.doesNotMatch(data,/\.text|_start:|stats:|inspect_result:/);
 for(const [label,project] of Object.entries(lesson.projects).filter(([key])=>key!=="blank"))assert.equal(project.revealOnly,true,label);
 assert.equal(lesson.referenceExplanation.revealOnly,true);
 const explanation=lesson.referenceExplanation.paragraphs.join("\n");
 assert.match(explanation,/n\+1 array load instructions/);
 assert.match(explanation,/single-load-per-element implementation is also correct/);
 assert.match(explanation,/unchanged sentinel alone does not prove/);
 assert.equal(lesson.observationContract.currentOnly,true);
 assert.deepEqual(lesson.observationContract.registers,["s0","s1","s2"]);
 assert.deepEqual(lesson.observationContract.output,{symbol:"out",byteLength:24,offsets:{min:0,max:8,sum:16}});
 assert.equal(lesson.observationContract.expectedSeparate,true);
 assert.match(lesson.observationContract.missingSymbols,/manual debugging.*never show stale success/);
});

test("14.1 all eleven own-draft ordinary numeric cases and signed wrapping expected values",()=>{
 assert.equal(lesson.caseTable.length,11);
 for(const {id,input,expected,ownDraftTask} of lesson.caseTable){
  const n=input.length,values=input.map(BigInt);
  assert.ok(n<=64);
  assert.match(ownDraftTask,/In your own source/);
  assert.match(ownDraftTask,/a2=out/);
  assert.match(ownDraftTask,/not a revealed reference/);
  let actual;
  if(n===0){
   assert.match(ownDraftTask,/values immediately before end_values/);
   assert.match(ownDraftTask,/a0=0, a1=0/);
   actual=[0n,0n,0n];
  }else{
   assert.ok(ownDraftTask.includes("a1="+n+" (the element count)"),id);
   assert.match(ownDraftTask,/a0=values/);
   assert.match(ownDraftTask,/guards/);
   const min=values.reduce((a,b)=>a<b?a:b),max=values.reduce((a,b)=>a>b?a:b);
   actual=[min,max,BigInt.asIntN(64,values.reduce((a,b)=>a+b,0n))];
  }
  assert.deepEqual(actual.map(String),expected,id);
 }
 assert.match(lesson.rubric[2],/all n distinct in-range elements visited/);
 assert.doesNotMatch(lesson.rubric.join(" "),/exact.*load|n\+1/);
});

test("blank assessment ZIP has empty learner assembly plus explicit visible linker and current build options",async()=>{
 const {projectArchive,readProjectArchive}=await import("../site/course/project-workspace.js");
 const {readFile}=await import("node:fs/promises");
 const spec=JSON.parse(await readFile(new URL("../content/chapter-14/array-statistics.json",import.meta.url),"utf8"));
 const cfg=spec.assessmentProject,source=await readFile(new URL("../"+cfg.linkerSource,import.meta.url),"utf8");
 const selected={entry:cfg.entry,files:[{name:cfg.entry,source:""},{name:cfg.linkerFile,source}],buildOptions:cfg.buildOptions};
 const actual=await readProjectArchive(projectArchive(selected),selected);
 assert.equal(actual.files["lesson.s"],"");
 assert.equal(actual.files["user.ld"],source);
 assert.deepEqual(actual.buildOptions,cfg.buildOptions);
});
