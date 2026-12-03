// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {readFile} from "node:fs/promises";import {test} from "node:test";import {build} from "../tools/course-runner.js";import {readElf} from "../site/course/elf.js";
const ids=["read-binary32","precision-binary64-rounding","fp-load-store","fp-arithmetic-rounding","hard-float-call","numerical-calibration"],file=n=>readFile(new URL("../content/chapter-8/"+n,import.meta.url),"utf8");
for(const [i,id] of ids.entries())test(id+" authored exact source/model distinction and explicit machine gate",async()=>{
 const c=JSON.parse(await file(id+".json"));assert.equal(c.id,id);assert.equal(c.module,"chapter-8");assert.ok(c.before.length&&c.experiment.task);assert.ok(c.referenceVersions.some(r=>r.title==="IEEE 754-2019"));
 if(i<2){assert.equal(c.kind,"conceptual-model");assert.match(c.integrationGate,/No Run/);await assert.rejects(file(id+".s"),{code:"ENOENT"});return;}
 assert.equal(c.kind,"program");assert.ok(c.foldSource&&c.observe.includes(c.result));
 if(id==="hard-float-call"){
  assert.match(c.integrationGate,/integrated exact-head actual ABI\/context/);
  assert.match(c.integrationGate,/complete chapter review and publication gates/);
  assert.match(c.integrationGate,/no claim of general F\/D/);
 }else{
  assert.match(c.integrationGate,/BLOCKED/);assert.match(c.integrationGate,/#84/);
 }
 for(const name of [id+".s",...Object.values(c.chapterDrafts).map(d=>d.sourceFile)]){
  const source=await file(name);if(name.endsWith("-blank.s")){assert.equal(source,"");continue;}
  assert.match(source,/^\.option norvc\n/);assert.match(source,/^_start:$/m);assert.match(source,/^inspect_result:$/m);assert.match(source,/^    ecall$/m);assert.doesNotMatch(source,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.incbin|\.include/);
  const b=await build(source,{kind:"program",language:"asm"});assert.equal(b.program,source);assert.equal(readElf(b.elf).view.getUint32(48,true)&6,4);
  // Assembly and actual ELF flag only — not a broad runtime qualification.
 }
 assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
 if(id==="hard-float-call"){
  const context=c.contextActivity;
  assert.equal(context.state,"SPEC_READY");
  assert.equal(context.spec,"#97 comment 7372723081");
  assert.equal(context.sourceFile,"fp-process-context.s");
  assert.deepEqual(context.checkpoints,["parent_before_fork","child_inherited","child_before_sleep","child_resumed","parent_resumed"]);
  const source=await file(context.sourceFile);
  assert.match(source,/^\.option norvc\n/);assert.match(source,/^_start:$/m);
  assert.doesNotMatch(source,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.incbin|\.include/);
  for(const label of context.checkpoints)assert.match(source,new RegExp("^"+label+":$","m"));
  const b=await build(source,{kind:"program",language:"asm"});
  assert.equal(b.program,source);const elf=readElf(b.elf);
  assert.equal(elf.view.getUint32(48,true)&6,4);
  for(const label of context.checkpoints)assert.ok(elf.symbols.has(label),label);
  // SPEC_READY approves the exact authored source, not the final review gate.
  // Actual context and lifecycle are separately asserted in chapter8-process-context.test.js.
 }
});
