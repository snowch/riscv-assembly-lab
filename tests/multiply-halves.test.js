// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { build, execute } from "../tools/course-runner.js";
import { linkedInstruction, resolveBreakpoints } from "../site/course/debugging.js";
import { registerIndex } from "../site/course/model.js";
import { bits, destinations, lesson, multiplyInputs, operations, productOracle, repaired, starter, wrongCases } from "./fixtures/multiply-cases.js";

async function observe(source, a, b) {
  const built = await build(multiplyInputs(source, a, b), lesson);
  assert.equal(built.program, multiplyInputs(source, a, b));
  const line = built.program.split("\n").findIndex(text => text.trim() === "mul t2,t0,t1") + 1;
  const [entry] = resolveBreakpoints(built, {lines: [line]});
  const result = BigInt(linkedInstruction(built, "inspect_result").address);
  const {vm, output} = execute(built.elf, {debugEntry: entry});
  const read = reg => vm.read_register(registerIndex(reg));
  try {
    const actual = [];
    for (const [index, destination] of destinations.entries()) {
      const pc = vm.read_pc();
      assert.equal(pc, entry + 4n * BigInt(index));
      const instruction = built.disassembly.find(row => BigInt(row.address) === pc);
      assert.match(instruction.text, new RegExp(`^mul(?:h|hu|hsu|w)?\\s+${destination},t0,t1$`));
      assert.equal(read("t0"), bits(a));
      assert.equal(read("t1"), bits(b));
      vm.run_cycles(1);
      assert.equal(vm.read_pc(), pc + 4n);
      actual.push(read(destination));
      assert.equal(read("zero"), 0n);
    }
    assert.equal(vm.read_pc(), result);
    assert.deepEqual(destinations.map(read), actual);
    assert.equal(read("t0"), bits(a));
    assert.equal(read("t1"), bits(b));
    let serial = output.replaceAll("\r", "");
    for (let i = 0; i < 1200 && !serial.includes("\n__COURSE_DONE__"); i++) {
      vm.run_cycles(100000);
      for (let byte; (byte = vm.get_output()) !== 0;) if (byte !== 13) serial += String.fromCharCode(byte);
    }
    assert.match(serial, /workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    return actual;
  } finally {
    vm.free();
  }
}

test("actual XV6 single steps qualify all five multiply instructions for the seven specified vectors", async () => {
  assert.deepEqual(starter.split("\n").filter(row => row.trim().startsWith("mul")).map(row => row.trim().split(" ")[0]), operations);
  for (const [a, b, ...results] of lesson.workedCases.rows) {
    const actual = await observe(starter, a, b);
    assert.deepEqual(actual, results.map(bits), `specified vector ${a} × ${b}`);
    assert.deepEqual(actual, productOracle(a, b), `BigInt oracle for ${a} × ${b}`);
  }
});

test("the repaired complete exercise passes four fresh cases and each wrong opcode fails independently", async () => {
  for (const [a, b, ...results] of lesson.chapterDrafts.exercise.cases) {
    const actual = await observe(repaired, a, b);
    assert.deepEqual(actual, results.map(bits));
    assert.deepEqual(actual, productOracle(a, b));
  }
  for (const {source, input: [a, b], wrongIndex} of wrongCases) {
    const actual = await observe(source, a, b);
    const expected = productOracle(a, b);
    assert.deepEqual(actual.flatMap((value, i) => value === expected[i] ? [] : [i]), [wrongIndex]);
  }
});

test("product evidence retains only captured destinations for one build and one operand pair", async () => {
  const {createProductTracker} = await import("../site/course/product-observation.js");
  const {registerReading} = await import("../site/course/number-readings.js");
  const track = createProductTracker();
  const build = {};
  const registers = {t0: -2n, t1: 3n};
  const hex = value => registerReading(value).hex;
  const capture = (operation, destination, after) => ({
    operation, destination, after,
    inputs: [{name: "t0", value: hex(registers.t0)}, {name: "t1", value: hex(registers.t1)}],
  });
  assert.deepEqual(track(build, registers, capture("mul", "t2", null)), {});
  // A captured value is passed through, even when it differs from the oracle.
  const low = hex(23n);
  assert.deepEqual(track(build, registers, capture("mul", "t2", low)), {mul: low});
  assert.deepEqual(track(build, registers, capture("mulh", "t4", hex(-1n))), {mul: low});
  assert.deepEqual(track(build, registers, capture("mulhu", "t4", hex(2n))), {mul: low, mulhu: hex(2n)});
  assert.deepEqual(track(build, {...registers, t1: 4n}, capture("mulhu", "t4", hex(2n))), {});
  assert.deepEqual(track({}, registers, null), {});
  assert.deepEqual(track(null, null, null), {});
});
