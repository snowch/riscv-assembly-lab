// Copyright © 2026 Christopher Snow
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, execute } from "../tools/course-runner.js";
import { focusLessonId, focusRegions } from "../site/course/source-folding.js";

const starter = await readFile(new URL("../content/opening/focus-on-instructions.s", import.meta.url), "utf8");
const lesson = { id: focusLessonId, kind: "program", language: "asm" };

test("focus regions preserve the calculation and exact result label", () => {
  assert.deepEqual(focusRegions(starter), [
    { id: "entry", label: "Entry and setup", first: 1, last: 4 },
    { id: "exit", label: "Exit", first: 9, last: 11 },
  ]);
  assert.deepEqual(focusRegions(starter.replace("inspect_result:", "moved:")), []);
  assert.equal(focusRegions("# first line\n" + starter)[0].last, 5);
});

test("complete folding lesson builds deterministic ELF and reaches real checkpoint values", async () => {
  assert.equal(await readFile(new URL("../site/lessons/focus-on-instructions/lesson.s", import.meta.url), "utf8"), starter);
  const original = await build(starter, lesson);
  assert.equal(original.program, starter);
  assert.deepEqual((await build(starter, lesson)).elf, original.elf);
  assert.deepEqual(original.disassembly.filter(row => row.sourceLine === 5).map(row => row.bytes),
    ["b7 12 00 00", "9b 82 12 00"]);

  for (const [left, right, sum] of [[4097,5,4102],[31,5,36],[2048,7,2055],[31,0,31],[-4,7,3],[4097,-5,4092]]) {
    const source = starter.replace("li t0, 4097", "li t0, " + left).replace("addi t1, x0, 5", "addi t1, x0, " + right);
    const built = source === starter ? original : await build(source, lesson);
    assert.equal(built.program, source);
    const checkpoint = built.symbols.find(symbol => symbol.name === "inspect_result");
    assert.ok(checkpoint);
    assert.equal(built.disassembly.find(row => row.address === checkpoint.address).sourceLine, 9);
    const address = BigInt(checkpoint.address);
    const { vm } = execute(built.elf, { debugEntry: built.entry });
    try {
      let found = false;
      for (let i = 0; i < 1200 && !found; i++)
        found = vm.run_until_breakpoints(new BigUint64Array([address]), 100000);
      assert.ok(found);
      assert.equal(vm.read_pc(), address);
      assert.deepEqual([5,6,7].map(register => BigInt.asIntN(64, vm.read_register(register))),
        [left, right, sum].map(BigInt));
    } finally { vm.free(); }
  }
});
