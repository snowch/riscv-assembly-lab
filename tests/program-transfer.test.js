// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { build, execute } from "../tools/course-runner.js";
import { newProject, normaliseProject, projectContext, importProject, serialiseProject } from "../site/playground/projects.js";
import { linkedInstruction, resolveBreakpoints } from "../site/course/debugging.js";

const base = new URL("../", import.meta.url);
const text = path => readFile(new URL(path, base), "utf8");
const reference = await text("content/opening/write-your-own-program-reference.s");

test("reference download and source bundle contain exactly the canonical program and pinned script", async () => {
  assert.equal(await text("site/lessons/take-program-outside/sum.s"), reference);
  const zip = await readFile(new URL("site/lessons/take-program-outside/xv6-reference.zip", base));
  const entries = {};
  for (let offset = 0; zip.readUInt32LE(offset) === 0x04034b50;) {
    const length = zip.readUInt32LE(offset + 18);
    const nameLength = zip.readUInt16LE(offset + 26);
    const start = offset + 30;
    const name = zip.subarray(start, start + nameLength).toString();
    const dataStart = start + nameLength + zip.readUInt16LE(offset + 28);
    entries[name] = zip.subarray(dataStart, dataStart + length).toString();
    offset = dataStart + length;
  }
  assert.equal(entries["sum.s"], reference);
  assert.equal(entries["user.ld"], await text("site/course/user.ld"));
  assert.match(entries["README.txt"], /021d59ebe9112af3ebd1fd7823c3d70e94b85895/);
  assert.equal(entries["prepare-xv6-image.mjs"], await text("content/opening/prepare-xv6-image.mjs"));
  assert.equal(entries["filesystem.mjs"], await text("site/filesystem.js"));
  assert.equal(entries["LICENSE-xv6-lab.txt"], await text("site/vendor/LICENSE-xv6-lab"));

});

test("actual imported complete projects reach the same result checkpoint and finish", async () => {
  for (const [left, middle, right, sum] of [[7,5,9,21],[4,8,3,15],[0,4,8,12],[13,9,0,22]]) {
    const source = reference.replace("addi t0, x0, 7", `addi t0, x0, ${left}`)
      .replace("addi t1, x0, 5", `addi t1, x0, ${middle}`)
      .replace("addi t3, x0, 9", `addi t3, x0, ${right}`);
    const project = normaliseProject({ ...newProject("program","Three-number sum"), source });
    const imported = importProject(serialiseProject(project));
    assert.equal(imported.source, source);
    const built = await build(imported.source, projectContext(imported));
    assert.equal(built.program, source);
    const line = linkedInstruction(built, "inspect_result").sourceLine;
    const [address] = resolveBreakpoints(built, {lines:[line]});
    assert.equal(address, BigInt(linkedInstruction(built,"inspect_result").address));
    const {vm, output} = execute(built.elf, {debugEntry:address});
    try {
      assert.equal(vm.read_pc(), address);
      assert.deepEqual([5,6,28,7].map(register => vm.read_register(register)), [left,middle,right,sum].map(BigInt));
      let transcript = output.replaceAll("\r","");
      for (let i=0;i<1200 && !transcript.includes("\n__COURSE_DONE__");i++) {
        vm.run_cycles(100000);
        for (let byte; (byte=vm.get_output())!==0;) {
          if (byte!==13) transcript+=String.fromCharCode(byte);
        }
      }
      assert.match(transcript,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    } finally { vm.free(); }
  }
});
