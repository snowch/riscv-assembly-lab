// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createLoopObservation } from "../site/course/branch-observation.js";
import { linkedInstruction, resolveBreakpoints } from "../site/course/debugging.js";
import { REGISTERS } from "../site/course/model.js";
import { build, execute } from "../tools/course-runner.js";

const dir = new URL("../content/chapter-2/", import.meta.url);
const read = name => readFile(new URL(name, dir), "utf8");
const lesson = JSON.parse(await read("loop-sum.json"));
const starter = await read("loop-sum.s");
const exercise = await read("loop-sum-exercise.s");
const input = (source, n) => source.replace("addi t0, x0, 3", "addi t0, x0, " + n);
const snapshot = vm => ({
  registers: Object.fromEntries(REGISTERS.map((name, index) => [name, vm.read_register(index)])),
});

async function machine(source) {
  const built = await build(source, lesson);
  assert.equal(built.program, source);
  const loop = BigInt(linkedInstruction(built, "loop").address);
  const done = BigInt(linkedInstruction(built, "done").address);
  const breakpoints = new BigUint64Array(resolveBreakpoints(built, {symbols: ["loop", "done"]}));
  assert.deepEqual([...breakpoints], [loop, done]);
  return { built, loop, done, breakpoints, ...execute(built.elf, {debugEntry: loop}) };
}

function finish(vm, output) {
  let serial = output.replaceAll("\r", "");
  for (let i = 0; i < 1200 && !serial.includes("\n__COURSE_DONE__"); i++) {
    vm.run_cycles(100000);
    for (let b; (b = vm.get_output()) !== 0;) if (b !== 13) serial += String.fromCharCode(b);
  }
  assert.match(serial, /workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
}

function observations(built, vm) {
  const track = createLoopObservation(lesson);
  const view = {context: lesson, build: built, paused: true, busy: false, stale: false, badge: "Paused"};
  const at = (id, lastStep = null, changes = {}) =>
    track({...view, pc: vm.read_pc(), state: snapshot(vm), pauseId: id, lastStep, ...changes});
  return {at};
}

test("2.11 complete visible loop executes all canonical inputs and independent repair cases", async () => {
  const repaired = exercise.replace("bge t0, t1, done", "blt t0, t1, done");
  assert.equal(repaired, starter);
  for (const [nText, sumText] of lesson.workedCases.rows) {
    const n = BigInt(nText);
    const {vm, output, built, loop, done, breakpoints} = await machine(input(repaired, n));
    try {
      const {at} = observations(built, vm);
      let pauseId = 1;
      for (let counter = 1n; counter <= n + 1n; counter++) {
        assert.equal(vm.read_pc(), loop);
        const before = at(pauseId).visits.at(-1);
        const registers = before.state.registers;
        assert.equal(registers.t0, n);
        assert.equal(registers.t1, counter);
        assert.equal(registers.t2, (counter - 1n) * counter / 2n);
        assert.equal(registers.zero, 0n);
        assert.equal(before.ordinal, Number(counter));
        assert.equal(before.after, null);
        assert.equal(before.instruction.target, done);
        assert.equal(before.instruction.fall, loop + 4n);
        vm.run_cycles(1);
        const next = vm.read_pc();
        const exit = counter > n;
        const observed = at(++pauseId, {from: loop, to: next});
        assert.deepEqual(observed.visits.at(-1).after, {
          pc: exit ? done : loop + 4n,
          path: exit ? "taken" : "fall-through",
        });
        assert.equal(observed.state.registers.t2, registers.t2);
        assert.equal(observed.atDone, exit);
        if (!exit) {
          assert.equal(vm.run_until_breakpoints(breakpoints, 100), true);
          pauseId++;
        }
      }
      assert.equal(vm.read_pc(), done);
      assert.equal(snapshot(vm).registers.t2, BigInt(sumText));
      finish(vm, output);
    } finally {
      vm.free();
    }
  }
});

test("wrong BGE exits early for positive inputs and keeps visiting loop for zero", async () => {
  for (const [nText] of lesson.chapterDrafts.exercise.cases) {
    const n = BigInt(nText);
    const {vm, output, done, loop, breakpoints} = await machine(input(exercise, n));
    try {
      assert.equal(vm.run_until_breakpoints(breakpoints, 100), true);
      if (n > 0n) {
        assert.equal(vm.read_pc(), done);
        assert.equal(snapshot(vm).registers.t2, 0n);
        finish(vm, output);
      } else {
        for (let counter = 2n; counter <= 5n; counter++) {
          assert.equal(vm.read_pc(), loop);
          assert.equal(snapshot(vm).registers.t1, counter);
          assert.equal(vm.run_until_breakpoints(breakpoints, 100), true);
        }
      }
    } finally {
      vm.free();
    }
  }
});

test("self-target steps bind the prior visit and Continue and inspection add no inferred observation", async () => {
  const source = starter.replace("blt t0, t1, done", "beq x0, x0, loop");
  const {vm, built, loop, breakpoints} = await machine(source);
  try {
    const {at} = observations(built, vm);
    assert.equal(at(1).visits.length, 1);
    assert.equal(at(1).visits.length, 1);
    vm.run_cycles(1);
    assert.equal(vm.read_pc(), loop);
    let thisPause = at(2, {from: loop, to: loop});
    assert.equal(thisPause.visits.length, 2);
    assert.deepEqual(thisPause.visits[0].after, {pc: loop, path: "taken"});
    assert.equal(thisPause.visits[1].after, null);
    assert.equal(at(2).visits.length, 2);
    assert.equal(vm.run_until_breakpoints(breakpoints, 100), true);
    thisPause = at(3);
    assert.equal(thisPause.visits.length, 3);
    assert.equal(thisPause.visits[1].after, null);
    assert.equal(thisPause.visits[2].after, null);
    assert.deepEqual(at(3, null, {stale: true}).visits, []);
    assert.equal(at(1, null, {build: {...built}}).visits[0].ordinal, 1);
    assert.deepEqual(at(1, null, {badge: "Stopped"}).visits, []);
  } finally {
    vm.free();
  }
});

test("generated loop lesson uses one complete editable source and a single debugger toolbar", async () => {
  const html = await readFile(new URL("../site/lessons/loop-sum/index.html", import.meta.url), "utf8");
  const downloadable = await readFile(new URL("../site/lessons/loop-sum/lesson.s", import.meta.url), "utf8");
  assert.equal(downloadable, starter);
  assert.equal((html.match(/id="continue"/g) ?? []).length, 1);
  assert.doesNotMatch(html + starter + exercise, /mermaid/i);
});
