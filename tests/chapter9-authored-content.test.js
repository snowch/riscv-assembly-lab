// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {readFile} from "node:fs/promises";import {test} from "node:test";import {build} from "../tools/course-runner.js";
import {rv64ActiveSourceLines} from "../site/course/source-target-lines.js";
// Keep byte-for-byte checks for original external-only files; shared files
// retain the exact original RV64 instruction/data path.
const nativeExternal=(file,expected)=>file.includes("LAB_PICO2")?assert.equal(rv64ActiveSourceLines(file).filter(Boolean).join("\n"),expected.split("\n").filter(Boolean).join("\n")):assert.equal(file,expected);
const ids=["compressed-mixed-width","zbb-bit-operations","vector-length","vector-load-add-store","vector-mask-strip-mining","scalar-vector-add"],file=n=>readFile(new URL("../content/chapter-9/"+n,import.meta.url),"utf8");
for(const [i,id] of ids.entries())test(id+" complete explicit source and scoped target manifest",async()=>{
 const c=JSON.parse(await file(id+".json"));assert.equal(c.id,id);assert.equal(c.module,"chapter-9");assert.ok(c.foldSource&&c.observe.includes(c.result));assert.ok(c.before.length&&c.experiment.task&&c.integrationGate);
 const source=await file(id+".s");assert.match(source,/^\.option norvc\n/);assert.match(source,/^_start:$/m);assert.match(source,/^inspect_result:$/m);assert.match(source,/li a7,2/);
 const b=await build(source,{kind:"program",language:"asm"});assert.equal(b.program,source);
 if(i>0){assert.equal(c.track,"advanced-external-candidate");const external=await file(c.externalSource);nativeExternal(external,source.replace("li a7,2","li a7,93"));const e=await build(external,{kind:"program",language:"asm"},{},"linux");assert.equal(e.program,external);}
 for(const draft of Object.values(c.chapterDrafts)){const s=await file(draft.sourceFile);if(draft.sourceFile.endsWith("-blank.s"))assert.equal(s,"");else assert.match(s,/^_start:$/m);if(draft.externalSource)nativeExternal(await file(draft.externalSource),s.replace("li a7,2","li a7,93"));}
 assert.doesNotMatch(source,/__COURSE_(?:DONE|STATE)__|RVLAB_STATE|\.include|\.incbin/);assert.doesNotMatch(JSON.stringify(c),/mermaid/i);
});
