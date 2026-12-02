// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { build, execute } from "../tools/course-runner.js";
import { resolveBreakpoints } from "../site/course/debugging.js";
import { readElf } from "../site/course/elf.js";
import { fetchPrediction, fetchStartLine } from "../site/course/fetch-observation.js";
import { REGISTERS } from "../site/course/model.js";
import {
  decodeBJ, decodeRAdd, encodingSourceLine, linkedEncoding, pcRelative,
} from "../site/course/encoding-observation.js";
import {
  addWord, branchWord, lesson, repaired, sourceFor, starter, unsigned, worked,
} from "./fixtures/fetch-next-pc-cases.js";

const registers = vm => Object.fromEntries(REGISTERS.map((name, i) => [name, vm.read_register(i)]));

function instruction(build, elf, pc, word) {
  const mapped = linkedEncoding(build, pc);
  assert.ok(mapped, "GNU disassembly maps the actual linked instruction");
  const fileOffset = elf.offset(Number(pc));
  const fileWord = BigInt(elf.view.getUint32(fileOffset, true));
  assert.equal(fileWord, word);
  assert.equal(mapped.word, fileWord);
  return mapped;
}

async function observe(input, branch, result) {
  const source = sourceFor(input, branch);
  const built = await build(source, lesson);
  assert.equal(built.program, source);
  const elf = readElf(built.elf);
  const [addPc] = resolveBreakpoints(built, { lines: [encodingSourceLine(source)] });
  const [branchPc] = resolveBreakpoints(built, { lines: [encodingSourceLine(source, "b-j")] });
  const matched = BigInt(elf.symbols.get("matched").value);
  const checkpoint = BigInt(elf.symbols.get("inspect_result").value);
  assert.equal(branchPc, addPc + 4n);
  assert.equal(matched, branchPc + 12n);
  assert.equal(checkpoint, matched + 4n);
  assert.deepEqual(resolveBreakpoints(built, { symbols: ["inspect_result"] }), [checkpoint]);

  const add = decodeRAdd(instruction(built, elf, addPc, addWord));
  assert.deepEqual(add.bytes, ["b3", "83", "62", "00"]);
  assert.deepEqual([add.operation, add.rd, add.rs1, add.rs2], ["ADD", "t2", "t0", "t1"]);
  const conditional = decodeBJ(instruction(built, elf, branchPc, branchWord(branch)));
  assert.deepEqual(conditional.bytes, ["63", branch === "beq" ? "86" : "96", "c3", "01"]);
  assert.deepEqual(
    [conditional.operation, conditional.rd, conditional.rs1, conditional.rs2, conditional.immediate],
    [branch.toUpperCase(), null, "t2", "t3", 12n],
  );
  const { target, fallthrough } = pcRelative(conditional);
  assert.equal(target, matched);
  assert.equal(fallthrough, branchPc + 4n);

  const { vm, output, paused } = execute(built.elf, { debugEntry: addPc });
  assert.equal(paused, true);
  try {
    assert.equal(vm.read_pc(), addPc);
    const before = registers(vm);
    const predictedAdd=fetchPrediction(linkedEncoding(built,addPc),before);
    assert.equal(predictedAdd.sum,unsigned(input.sum));assert.equal(predictedAdd.next,branchPc);
    assert.equal(fetchStartLine(source),encodingSourceLine(source));
    for (const [name, value] of Object.entries({
      t0: input.a, t1: input.b, t2: 99, t3: input.compare, t4: 77, zero: 0,
    })) assert.equal(before[name], unsigned(value), name);

    vm.run_cycles(1);
    assert.equal(vm.read_pc(), branchPc);
    const afterAdd = registers(vm);
    const predictedBranch=fetchPrediction(linkedEncoding(built,branchPc),afterAdd);
    assert.equal(predictedBranch.next,result?target:fallthrough);assert.equal(predictedBranch.decoded.rd,null);
    assert.deepEqual(afterAdd, { ...before, t2: unsigned(input.sum) });
    assert.equal(afterAdd.t2, unsigned(before.t0 + before.t1));

    vm.run_cycles(1);
    const branchNext = vm.read_pc();
    assert.equal(branchNext, result ? target : fallthrough);
    const afterBranch = registers(vm);
    // The branch changes PC with every architectural register preserved.
    assert.deepEqual(afterBranch, afterAdd);

    const assignment = instruction(built, elf, branchNext, result ? 0x00100e93n : 0x00000e93n);
    assert.equal(fetchPrediction(assignment,afterBranch),null);
    assert.equal(decodeRAdd(assignment), null);
    assert.equal(decodeBJ(assignment), null);
    vm.run_cycles(1);
    const final = { ...afterAdd, t4: BigInt(result) };
    assert.deepEqual(registers(vm), final);
    if (!result) {
      const jumpPc = vm.read_pc();
      assert.equal(jumpPc, fallthrough + 4n);
      const jump = decodeBJ(instruction(built, elf, jumpPc, 0x0080006fn));
      assert.equal(jump.rd, "zero");
      assert.equal(pcRelative(jump).target, checkpoint);
      vm.run_cycles(1);
      assert.deepEqual(registers(vm), final);
    }
    assert.equal(vm.read_pc(), checkpoint);
    const observed = registers(vm);
    assert.deepEqual(observed, final);

    let serial = output.replaceAll("\r", "");
    for (let i = 0; i < 1200 && !serial.includes("\n__COURSE_DONE__"); i++) {
      vm.run_cycles(100000);
      for (let byte; (byte = vm.get_output()) !== 0;)
        if (byte !== 13) serial += String.fromCharCode(byte);
    }
    assert.match(serial, /workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    console.log("xv6", input.a, input.b, input.compare, branch,
      "ADD PC", addPc.toString(16), "branch next PC", branchNext.toString(16),
      "inspect_result", checkpoint.toString(16), "t2", BigInt.asIntN(64, observed.t2).toString(),
      "t4", observed.t4.toString());
    return Number(observed.t4);
  } finally {
    vm.free();
  }
}

test("worked starter and edit execute actual ADD and both BEQ next-PC paths", async () => {
  assert.equal(sourceFor(worked[0]), starter);
  for (const input of worked) await observe(input, "beq", input.result);
});

test("repaired BNE reaches the correct path for all fresh inputs and modulo-64 wrap", async () => {
  for (const input of repaired) await observe(input, "bne", input.result);
});

test("unchanged exercise BEQ reaches the wrong path on every fresh input", async () => {
  for (const input of repaired) {
    const actual = await observe(input, "beq", 1 - input.result);
    assert.notEqual(actual, input.result);
  }
});

test("actual malformed branch is rejected by the assembler", async () => {
  await assert.rejects(
    () => build(starter.replace("beq t2,t3,matched", "beq t2,missing,matched"), lesson),
    /illegal operands|missing/i,
  );
});
