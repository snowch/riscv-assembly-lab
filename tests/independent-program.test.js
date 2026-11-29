// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { build, execute } from "../tools/course-runner.js";
import { linkedInstruction, resolveBreakpoints } from "../site/course/debugging.js";
import { resultLabel } from "../site/course/independent-program.js";

const content = new URL("../content/opening/", import.meta.url);
const lesson = JSON.parse(await readFile(new URL("write-your-own-program.json", content), "utf8"));
const reference = await readFile(new URL("write-your-own-program-reference.s", content), "utf8");

function inputs(source, left, middle, right) {
  return source.replace("addi t0, x0, 7", `addi t0, x0, ${left}`)
    .replace("addi t1, x0, 5", `addi t1, x0, ${middle}`)
    .replace("addi t3, x0, 9", `addi t3, x0, ${right}`);
}

async function observe(source, expected) {
  const built = await build(source, lesson);
  assert.equal(built.program, source);
  const checkpoint = linkedInstruction(built, resultLabel);
  assert.ok(checkpoint);
  const address = BigInt(checkpoint.address);
  assert.deepEqual(resolveBreakpoints(built, { symbols: [resultLabel, "absent"] }), [address]);
  const { vm, output } = execute(built.elf, { debugEntry: address });
  try {
    assert.equal(vm.read_pc(), address);
    assert.deepEqual([5, 6, 28, 7].map(register => vm.read_register(register)), expected.map(BigInt));
    let terminal = output.replaceAll("\r", "");
    for (let i = 0; i < 1200 && !terminal.includes("\n__COURSE_DONE__"); i++) {
      vm.run_cycles(100000);
      for (let byte; (byte = vm.get_output()) !== 0;)
        if (byte !== 13) terminal += String.fromCharCode(byte);
    }
    assert.match(terminal, /workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    return checkpoint.address - built.entry;
  } finally {
    vm.free();
  }
}

test("the six input sets reach the linked checkpoint and finish through actual xv6", async () => {
  for (const [left, middle, right, sum] of lesson.cases) {
    const offset = await observe(inputs(reference, left, middle, right), [left, middle, right, sum]);
    assert.equal(offset, 20);
  }
  const alternative = reference.replace("addi t0, x0, 7", "li t4, 7\n    mv t0, t4");
  assert.equal(await observe(alternative, [7, 5, 9, 21]), 24);
});

test("the broken sum produces real mismatches and can accidentally pass a case", async () => {
  const broken = reference.replace("add t2, t2, t3", "add t2, t0, t3");
  await observe(broken, [7, 5, 9, 16]);
  await observe(inputs(broken, 1, 2, 4), [1, 2, 4, 5]);
  await observe(inputs(broken, 15, 0, 6), [15, 0, 6, 21]);
});

test("missing entry and malformed code are rejected, and non-code symbols cannot select breakpoints", async () => {
  await assert.rejects(build("", lesson), /Enter some code/);
  await assert.rejects(build(reference.replaceAll("_start", "start"), lesson), /_start/);
  await assert.rejects(build(reference.replace("add t2, t2, t3", "not_an_opcode t2,t2,t3"), lesson), /not_an_opcode/);
  const built = await build(reference.replace("inspect_result:", "other:") + "\n.data\ninspect_result: .word 0\n", lesson);
  assert.equal(linkedInstruction(built, resultLabel), undefined);
  assert.deepEqual(resolveBreakpoints(built, { symbols: [resultLabel] }), []);
});
