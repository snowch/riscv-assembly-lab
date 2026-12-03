// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {readFile} from "node:fs/promises";import {source,artifact} from "./fixtures/chapter10-project.js";
const ids=["two-harts-shared-word","reservation-retry","atomic-add","lock-acquire-release","rvwmo-message-passing","coherence-consistency","fence-i-local","shared-counter-repair"];
for(const [i,id] of ids.entries())test(id+" explicit authored scope and complete projects",async()=>{
 const c=JSON.parse(await readFile(new URL("../content/chapter-10/"+id+".json",import.meta.url)));assert.equal(c.id,id);assert.equal(c.module,"chapter-10");assert.ok(c.before.length&&c.experiment.task);assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
 if([4,5].includes(i)){assert.equal(c.kind,"conceptual-model");assert.match(c.model.title,/no CPU Run/);assert.equal(c.projects,undefined);return;}
 assert.equal(c.kind,"program");assert.equal(c.foldSource,false);assert.match(c.integrationGate,id==="fence-i-local"?/Approved static replacement/:/Selected bounded ordinary hart reference/);assert.match(c.integrationGate,/independent/i);
 for(const p of Object.values(c.projects)){assert.deepEqual(p.files,p.exportFiles);const s=await source(p.folder,p.entry),ld=await source(p.folder,"lab.ld");assert.match(s,/^_start:$/m);assert.match(s,/^inspect_result:$/m);assert.doesNotMatch(s,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.incbin|\.include/);await artifact(s,ld);}
});
