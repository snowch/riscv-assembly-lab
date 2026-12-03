// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {readFile} from "node:fs/promises";import {source,artifact} from "./fixtures/chapter10-project.js";
const ids=["two-harts-shared-word","reservation-retry","atomic-add","lock-acquire-release","rvwmo-message-passing","coherence-consistency","fence-i-local","shared-counter-repair"];
for(const [i,id] of ids.entries())test(id+" explicit authored scope and complete projects",async()=>{
 const c=JSON.parse(await readFile(new URL("../content/chapter-10/"+id+".json",import.meta.url)));assert.equal(c.id,id);assert.equal(c.module,"chapter-10");assert.ok(c.before.length&&c.experiment.task);assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
 if([4,5].includes(i)){assert.equal(c.kind,"conceptual-model");assert.match(c.model.title,/no CPU Run/);assert.equal(c.projects,undefined);return;}
 assert.equal(c.kind,"program");assert.equal(c.foldSource,false);assert.match(c.integrationGate,id==="fence-i-local"?/Approved static replacement/:/Selected bounded ordinary hart reference/);assert.match(c.integrationGate,/independent/i);
 if(id==="shared-counter-repair"){
  const broken=await source(id,"lesson.s"),scaffold=await source(id,"lesson-scaffold.s");
  const answer=/\b(?:amoadd|amoswap|lr\.d|sc\.d)\b/i;
  assert.match(broken,/^\.equ MODE,0$/m);assert.match(scaffold,/^\.equ MODE,1$/m);
  for(const draft of [broken,scaffold]){
   assert.match(draft,/^\.equ COUNT,1$/m);assert.doesNotMatch(draft,answer);
  }
  assert.match(broken,/wait_ready:[\s\S]*sd t2,0\(s1\)/);
  assert.match(scaffold,/# TODO: perform an indivisible increment\n\s+nop/);
  const data=JSON.parse((await readFile(new URL("../site/lessons/shared-counter-repair/index.html",import.meta.url),"utf8")).match(/<script type="application\/json" id="lesson-data">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(data.projectAttemptGatedReference,["atomic-reference","lr-reference"]);assert.equal(data.projectAttemptActivity,"repair");
  assert.equal(data.starter,broken);assert.equal(data.chapterDrafts.repair.starter,scaffold);
  for(const [key,draft] of [["explore",broken],["repair",scaffold]]){
   const p=data.projectDrafts[key];assert.equal(p.files.find(f=>f.name===p.entry).source,draft);
  }
  assert.match(data.chapterDrafts["atomic-reference"].starter,/amoadd\.d\.aqrl/);
  assert.match(data.chapterDrafts["lr-reference"].starter,/lr\.d\.aq[\s\S]*sc\.d\.rl/);
 }
 for(const p of Object.values(c.projects)){assert.deepEqual(p.files,p.exportFiles);const s=await source(p.folder,p.entry),ld=await source(p.folder,"lab.ld");assert.match(s,/^_start:$/m);assert.match(s,/^inspect_result:$/m);assert.doesNotMatch(s,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.incbin|\.include/);await artifact(s,ld);}
});
