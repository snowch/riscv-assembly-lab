// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { build, execute } from "../tools/course-runner.js";
import { resolveBreakpoints } from "../site/course/debugging.js";
import { readElf } from "../site/course/elf.js";
import { REGISTERS } from "../site/course/model.js";
import {
  decodeBJ, decodeIS, decodeRAdd, decodeRArithmetic, linkedEncoding, pcRelative,
} from "../site/course/encoding-observation.js";
import { fresh, lesson, sourceFor, starter, unsigned, words, worked } from "./fixtures/independent-loop-cases.js";

const registers = vm => Object.fromEntries(REGISTERS.map((name, i) => [name, vm.read_register(i)]));
const signed = value => BigInt.asIntN(64, value).toString();

async function observe(input, repaired) {
  const source = sourceFor(input, repaired);
  const built = await build(source, lesson);
  assert.equal(built.program, source);
  const elf = readElf(built.elf);
  const loop = BigInt(elf.symbols.get("loop").value);
  const result = BigInt(elf.symbols.get("inspect_result").value);
  assert.equal(result, loop + 16n);
  assert.deepEqual(resolveBreakpoints(built, { symbols: ["loop"] }), [loop]);
  assert.deepEqual(resolveBreakpoints(built, { symbols: ["inspect_result"] }), [result]);

  const decoders = [decodeBJ, decodeRArithmetic, decodeIS, decodeBJ];
  const expectedBytes = ["63 88 02 00", repaired ? "b3 83 63 00" : "b3 83 63 40", "93 82 f2 ff", "6f f0 5f ff"];
  const descriptions = [
    ["BEQ", "B", null, "t0", "zero", 16n],
    [repaired ? "ADD" : "SUB", "R", "t2", "t2", "t1", null],
    ["ADDI", "I", "t0", "t0", null, -1n],
    ["JAL", "J", "zero", null, null, -12n],
  ];
  const decoded = new Map();
  for (const [i, word] of words(repaired).entries()) {
    const pc = loop + BigInt(i * 4);
    const actual = linkedEncoding(built, pc);
    assert.ok(actual);
    assert.equal(actual.word, word);
    assert.equal(BigInt(elf.view.getUint32(elf.offset(Number(pc)), true)), word);
    assert.equal(actual.bytes.join(" "), expectedBytes[i]);
    const instruction = decoders[i](actual);
    assert.deepEqual(
      [instruction.operation, instruction.format, instruction.rd, instruction.rs1, instruction.rs2, instruction.immediate],
      descriptions[i],
    );
    assert.equal(instruction.fields.map(field => field.bits).join(""), word.toString(2).padStart(32, "0"));
    if (i === 1) {
      assert.equal(instruction.fields.find(field => field.id === "funct7").value, repaired ? 0 : 0x20);
      assert.equal(decodeRAdd(actual)?.operation ?? null, repaired ? "ADD" : null);
    }
    decoded.set(pc, instruction);
  }
  assert.equal(pcRelative(decoded.get(loop)).target, result);
  assert.equal(pcRelative(decoded.get(loop)).fallthrough, loop + 4n);
  assert.equal(pcRelative(decoded.get(loop + 12n)).target, loop);

  const { vm, output, paused } = execute(built.elf, { debugEntry: loop });
  assert.equal(paused, true);
  const trace = [];
  const heads = [];
  try {
    assert.equal(vm.read_pc(), loop);
    const initial = registers(vm);
    assert.equal(initial.t0, BigInt(input.count));
    assert.equal(initial.t1, unsigned(input.increment));
    assert.equal(initial.t2, 0n);

    // Record only actual single-step transitions, in chronological pause order.
    // The input bound ensures at most 81 observed loop-region instructions.
    while (vm.read_pc() !== result && trace.length < 81) {
      const pc = vm.read_pc();
      const instruction = decoded.get(pc);
      assert.ok(instruction, "actual next PC is in the specified loop");
      const before = registers(vm);
      if (pc === loop) heads.push([before.t0, before.t2]);
      let expectedPc = pc + 4n;
      const expected = { ...before };
      switch (instruction.operation) {
        case "BEQ":
          expectedPc = before[instruction.rs1] === before[instruction.rs2]
            ? pcRelative(instruction).target : pcRelative(instruction).fallthrough;
          break;
        case "ADD":
          expected[instruction.rd] = unsigned(before[instruction.rs1] + before[instruction.rs2]);
          break;
        case "SUB":
          expected[instruction.rd] = unsigned(before[instruction.rs1] - before[instruction.rs2]);
          break;
        case "ADDI":
          expected[instruction.rd] = unsigned(before[instruction.rs1] + instruction.immediate);
          break;
        case "JAL":
          expectedPc = pcRelative(instruction).target;
          assert.equal(instruction.rd, "zero");
          break;
        default:
          assert.fail("unsupported loop instruction");
      }
      vm.run_cycles(1);
      const after = registers(vm);
      const next = vm.read_pc();
      assert.equal(next, expectedPc);
      assert.deepEqual(after, expected);
      assert.equal(after.t1, initial.t1);
      assert.equal(after.zero, 0n);
      trace.push({
        pause: trace.length + 1, pc, word: instruction.word, operation: instruction.operation,
        before: [before.t0, before.t2], after: [after.t0, after.t2], next,
      });
    }
    assert.equal(vm.read_pc(), result);
    assert.equal(trace.length, input.steps);
    assert.equal(trace.length, 4 * input.count + 1);
    const expectedHeads = Array.from({ length: input.count + 1 }, (_, i) => [
      BigInt(input.count - i), unsigned(i * input.increment * (repaired ? 1 : -1)),
    ]);
    assert.deepEqual(heads, expectedHeads);
    const actualFinal = registers(vm);
    assert.deepEqual(actualFinal, {
      ...initial, t0: 0n, t2: unsigned(repaired ? input.product : -input.product),
    });

    let serial = output.replaceAll("\r", "");
    for (let i = 0; i < 1200 && !serial.includes("\n__COURSE_DONE__"); i++) {
      vm.run_cycles(100000);
      for (let byte; (byte = vm.get_output()) !== 0;)
        if (byte !== 13) serial += String.fromCharCode(byte);
    }
    assert.match(serial, /workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    console.log("xv6", JSON.stringify(input), repaired ? "ADD" : "SUB",
      "loop", loop.toString(16), "inspect_result", result.toString(16),
      "observed steps", trace.length, "t2", signed(actualFinal.t2));
    if (input === worked) {
      for (const step of trace) console.log("observed", step.pause, step.pc.toString(16),
        step.word.toString(16).padStart(8, "0"), step.operation,
        step.before.map(signed).join(","), "→", step.after.map(signed).join(","), "next", step.next.toString(16));
    }
    return actualFinal.t2;
  } finally {
    vm.free();
  }
}

test("real default faulty and repaired loops retain all 13 chronological observed instruction transitions", async () => {
  assert.equal(sourceFor(worked, false), starter);
  assert.equal(await observe(worked, false), unsigned(-12));
  assert.equal(await observe(worked, true), 12n);
});

test("all fresh loop cases execute genuinely; zero count and zero increment can mask the SUB defect", async () => {
  for (const input of fresh) {
    assert.equal(await observe(input, true), unsigned(input.product));
    const faulty = await observe(input, false);
    assert.equal(faulty === unsigned(input.product), input.product === 0);
  }
});

test("unsupported R instructions stay unsupported and existing ADD decoder still rejects SUB", () => {
  const evidence = word => ({ word, pc: 0n, bytes: ["00", "00", "00", "00"] });
  const sub = decodeRArithmetic(evidence(0x406383b3n));
  assert.equal(sub.operation, "SUB");
  assert.deepEqual([sub.rd, sub.rs1, sub.rs2], ["t2", "t2", "t1"]);
  assert.equal(decodeRAdd(evidence(0x406383b3n)), null);
  assert.equal(decodeRArithmetic(evidence(0x026383b3n)), null); // MUL
  assert.equal(decodeRArithmetic({ ...evidence(0x006383b3n), bytes: ["01", "00"] }), null);
});

test("real out-of-range ADDI diagnostic followed by a successful repaired rebuild", async () => {
  await assert.rejects(() => build(starter.replace("addi t1,x0,4", "addi t1,x0,2048"), lesson),
    /illegal operands|2048/i);
  assert.throws(() => sourceFor({ ...worked, count: -1 }, true), RangeError);
  assert.equal(await observe(worked, true), 12n);
});
