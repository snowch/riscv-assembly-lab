// Copyright © 2026 Christopher Snow
// Authored content is staged until the shared integration lane enables new
// observation/model routes. This checks the authored programs and exercise
// tables against the same independently qualified fixtures that execute them.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import * as pseudo from "./fixtures/pseudo-link-cases.js";
import * as fetch from "./fixtures/fetch-next-pc-cases.js";
import * as datapath from "./fixtures/datapath-cases.js";
import * as loop from "./fixtures/independent-loop-cases.js";

const content = new URL("../content/chapter-3/", import.meta.url);
const source = path => readFile(new URL(path, content), "utf8");
const config = async id => JSON.parse(await source(id + ".json"));
const ids = ["pseudo-instructions-and-linking", "fetch-to-next-pc", "single-cycle-datapath", "multi-cycle-execution", "independent-loop-decode"];
const values = (...items) => items.map(String);

for (const id of ids) test(`${id} ships a complete source, scoped observation and separate editable drafts`, async () => {
  const copy = await config(id), starter = await source(id + ".s");
  assert.equal(copy.id, id);
  assert.equal(copy.module, "chapter-3");
  assert.equal(copy.kind, "program");
  assert.equal(copy.language, "asm");
  assert.equal(copy.foldSource, true);
  assert.ok(copy.observe.includes(copy.result));
  assert.ok(copy.observe.includes("zero"));
  assert.ok(copy.before.length && copy.firstRun && copy.firstObservation && copy.explanation.length && copy.experiment.task);
  for (const item of Object.values(copy.chapterDrafts)) {
    assert.ok(item.sourceFile && item.task);
    const draft = await source(item.sourceFile);
    if (item.sourceFile.endsWith("-blank.s")) { assert.equal(draft, ""); continue; }
    assert.match(draft, /^\.option norvc\n/);
    assert.match(draft, /^_start:$/m);
    assert.match(draft, /^inspect_result:\n    addi a0,x0,0\n    addi a7,x0,2\n    ecall$/m);
    if (item.cases) assert.ok(item.cases.every(row=>row.length===item.caseColumns.length));
  }
  assert.match(starter, /^\.option norvc\n/);
  assert.match(starter, /^_start:$/m);
  assert.match(starter, /^inspect_result:\n    addi a0,x0,0\n    addi a7,x0,2\n    ecall$/m);
  // Content must not accidentally add an extra runtime/editor or a hidden reporter.
  assert.doesNotMatch(starter, /__COURSE_(?:DONE|STATE)__|\.incbin|\.include/);
  assert.doesNotMatch(JSON.stringify(copy), /mermaid/i);
});

test("3.5 actual object-inspection starter and all four fresh tuples match authored exercise", async () => {
  const id = ids[0], copy = await config(id), draft = copy.chapterDrafts.exercise;
  assert.equal(copy.inspectObject, true);
  assert.equal(pseudo.starter, await source(draft.sourceFile));
  assert.equal(await source(id + ".s"), pseudo.sourceFor(pseudo.base));
  assert.deepEqual(draft.cases, pseudo.fresh.map(c => values(c.first,c.second,c.datum,c.callee,c.first+(c.callee === "add_one" ? 1 : 2),c.second,`${c.datum} address; inspect_result address`)));
});

test("3.6 conditional-branch cases match tested fresh tuples, including optional wrap as separate case", async () => {
  const id = ids[1], draft = (await config(id)).chapterDrafts.exercise;
  assert.equal(fetch.starter, await source(draft.sourceFile));
  assert.equal(await source(id + ".s"), fetch.sourceFor(fetch.worked[0]));
  assert.deepEqual(draft.cases, fetch.repaired.filter(c=>!c.wrap).map(c=>values(c.a,c.b,c.compare,c.sum,c.result)));
  assert.match(draft.caseInstructions, /wrap/);
});

for (const [id,starter,fixtures] of [[ids[2],datapath.starter,datapath.repaired],[ids[3],datapath.multicycleStarter,datapath.multicycleFresh]]) test(`${id} cases match executed inputs and both complete starter copies`, async () => {
  const draft = (await config(id)).chapterDrafts.exercise;
  assert.equal(starter, await source(draft.sourceFile));
  assert.equal(starter, datapath.sourceFor(datapath.worked[0]));
  assert.deepEqual(draft.cases, fixtures.map(c=>values(c.a,c.b,c.data,c.sum,c.loaded,c.result)));
});

test("3.9 faulty starter, separate repaired reference and blank practice match qualified trace/case contract", async () => {
  const id = ids[4], copy = await config(id);
  assert.equal(loop.starter, loop.sourceFor(loop.worked,false));
  assert.equal(await source(copy.chapterDrafts.reference.sourceFile), loop.sourceFor(loop.worked,true));
  assert.equal(await source(copy.chapterDrafts.blank.sourceFile), "");
  assert.deepEqual(copy.workedCases.rows, loop.fresh.map(c=>values(c.count,c.increment,c.product,c.steps)));
  assert.equal(copy.loopLabel, "loop");
  assert.equal(copy.chapterResultLabel, "inspect_result");
  assert.ok(copy.afterAttemptEvidence.length >= 3);
  assert.match(copy.afterAttemptEvidence.join(" "), /0x406383b3/);
  assert.doesNotMatch([copy.before,copy.firstRun,copy.firstObservation,copy.explanation].flat().join(" "), /0x406383b3|0x006383b3|0x00028863/);
});
