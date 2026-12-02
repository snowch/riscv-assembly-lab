// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeBJ, decodeIS, decodeRAdd } from "../site/course/encoding-observation.js";
import { instructionCycleSchedule, selectedInstructionTiming } from "../site/course/multicycle-model.js";

function evidence(word, pc = 0x10000n) {
  return { pc, word, bytes: Array.from({ length: 4 }, (_, i) =>
    Number((word >> BigInt(8 * i)) & 255n).toString(16).padStart(2, "0")) };
}

const regs = Object.freeze({ t0: 0x11000n, t1: 7n, t2: 5n, t3: 99n, t4: 88n, t5: 77n, zero: 0n });
const assertBoundaries = (cycles, pc, count) => {
  assert.deepEqual(cycles.map(c => c.cycle), Array.from({ length: count }, (_, i) => i + 1));
  for (const cycle of cycles.slice(0, -1)) {
    assert.equal(cycle.committed, false);
    assert.equal(cycle.architecturalPc, pc);
    assert.equal(cycle.registerWrite, null);
  }
  assert.equal(cycles.at(-1).committed, true);
};

test("ADD model latches the sum at period 3 and commits only at period 4", () => {
  const decoded = Object.freeze(decodeRAdd(evidence(0x00730e33n)));
  const schedule = instructionCycleSchedule(decoded, regs);
  assertBoundaries(schedule, decoded.pc, 4);
  assert.deepEqual(schedule.map(c => c.action), ["fetch", "decode", "sum", "writeback"]);
  assert.deepEqual(schedule[0].latches, { ir: decoded.word });
  assert.deepEqual(schedule[1].latches, { ir: decoded.word, a: 7n, b: 5n });
  assert.equal(schedule[2].latches.aluResult, 12n);
  assert.deepEqual(schedule[3].registerWrite, { register: "t3", value: 12n });
  assert.equal(schedule[3].architecturalPc, decoded.pc + 4n);
  assert.equal(regs.t3, 99n);
  assert.equal(instructionCycleSchedule(decoded, { t1: 0xffffffffffffffffn, t2: 1n })[2].latches.aluResult, 0n);
  assert.equal(instructionCycleSchedule(decoded, {})[2].latches.aluResult, null);
});

test("LD model has separate address, data-read and writeback periods; absent or mismatched declarations stay unknown", () => {
  const decoded = decodeIS(evidence(0x0082be83n));
  const schedule = instructionCycleSchedule(decoded, regs, { address: 0x11008n, value: 12n });
  assertBoundaries(schedule, decoded.pc, 5);
  assert.deepEqual(schedule.map(c => c.action), ["fetch", "decode", "address", "data-read", "writeback"]);
  assert.equal(schedule[1].latches.immediate, 8n);
  assert.equal(schedule[2].latches.aluResult, 0x11008n);
  assert.equal("memoryData" in schedule[2].latches, false);
  assert.equal(schedule[3].latches.memoryData, 12n);
  assert.deepEqual(schedule[4].registerWrite, { register: "t4", value: 12n });
  for (const declaration of [null, { address: 0x11010n, value: 19n }]) {
    const unknown = instructionCycleSchedule(decoded, regs, declaration);
    assert.equal(unknown[3].latches.memoryData, null);
    assert.equal(unknown[4].registerWrite.value, null);
  }
  assert.equal(regs.t4, 88n);
});

test("BEQ/BNE model commits only on period 3, with the same cycle count for either path", () => {
  for (const [word, equal, taken] of [
    [0x01de0663n, true, true], [0x01de0663n, false, false],
    [0x01de1663n, true, false], [0x01de1663n, false, true],
  ]) {
    const decoded = decodeBJ(evidence(word));
    const schedule = instructionCycleSchedule(decoded, { ...regs, t3: 12n, t4: equal ? 12n : 8n });
    assertBoundaries(schedule, decoded.pc, 3);
    assert.deepEqual(schedule.map(c => c.action), ["fetch", "decode", "branch-commit"]);
    assert.equal(schedule[2].latches.taken, taken);
    assert.equal(schedule[2].architecturalPc, decoded.pc + (taken ? 12n : 4n));
    assert.equal(schedule[2].registerWrite, null);
  }
  const unsupported = decodeIS(evidence(0x00100f13n));
  assert.equal(instructionCycleSchedule(unsupported, regs), null);
  assert.equal(instructionCycleSchedule(null, regs), null);
  const missing = instructionCycleSchedule(decodeBJ(evidence(0x01de0663n)), {});
  assert.equal(missing[2].architecturalPc, null);
});

test("fixed three-instruction timing comparison uses only supplied model periods", () => {
  const comparison = (single, multi, singleNs, multiNs) =>
    assert.deepEqual(selectedInstructionTiming(single, multi), { singleCycles: 3, multiCycles: 12, singleNs, multiNs });
  comparison(10, 3, 30, 36);
  comparison(10, 2, 30, 24);
  comparison(12, 2.5, 36, 30);
  comparison(12, 4, 36, 48);
  assert.equal(selectedInstructionTiming(0, 2), null);
  assert.equal(selectedInstructionTiming(12, Infinity), null);
});
