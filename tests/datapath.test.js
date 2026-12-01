// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { build, execute } from "../tools/course-runner.js";
import { observedBytes, resolveBreakpoints } from "../site/course/debugging.js";
import { readElf } from "../site/course/elf.js";
import { REGISTERS } from "../site/course/model.js";
import {
  decodeBJ, decodeIS, decodeRAdd, encodingSourceLine, linkedEncoding, pcRelative,
} from "../site/course/encoding-observation.js";
import {
  addWord, branchWord, lesson, loadLine, loadWord, multicycleFresh, multicycleStarter, offsets, repaired,
  sourceFor, starter, unsigned, worked,
} from "./fixtures/datapath-cases.js";

import { datapathPrediction, datapathText } from "../site/course/datapath-observation.js";
import { instructionCycleSchedule } from "../site/course/multicycle-model.js";

const registers = vm => Object.fromEntries(REGISTERS.map((name, i) => [name, vm.read_register(i)]));
const wordFromBytes = bytes => bytes.reduce((word, byte, i) => word | (BigInt(byte) << BigInt(i * 8)), 0n);

function instruction(built, elf, pc, expectedWord) {
  const evidence = linkedEncoding(built, pc);
  assert.ok(evidence, "actual GNU disassembly row");
  const word = BigInt(elf.view.getUint32(elf.offset(Number(pc)), true));
  assert.equal(word, expectedWord);
  assert.equal(evidence.word, word);
  return evidence;
}

async function observe(input, branch, result, qualifyModel = false) {
  const source = sourceFor(input, branch, qualifyModel ? multicycleStarter : starter);
  const built = await build(source, lesson);
  assert.equal(built.program, source);
  const elf = readElf(built.elf);
  const [addPc] = resolveBreakpoints(built, { lines: [encodingSourceLine(source)] });
  const [ldPc] = resolveBreakpoints(built, { lines: [loadLine(source)] });
  const [branchPc] = resolveBreakpoints(built, { lines: [encodingSourceLine(source, "b-j")] });
  const symbol = name => BigInt(elf.symbols.get(name).value);
  const data = symbol("lesson_data");
  const base = data + BigInt(input.base ?? 0);
  const address = base + BigInt(input.offset ?? 8);
  const matched = symbol("matched");
  const checkpoint = symbol("inspect_result");
  assert.deepEqual([ldPc, branchPc, matched, checkpoint],
    [addPc + 4n, addPc + 8n, addPc + 20n, addPc + 24n]);

  const add = decodeRAdd(instruction(built, elf, addPc, addWord));
  assert.deepEqual([add.operation, add.rd, add.rs1, add.rs2], ["ADD", "t3", "t1", "t2"]);
  assert.deepEqual(add.bytes, ["33", "0e", "73", "00"]);
  const load = decodeIS(instruction(built, elf, ldPc, loadWord(input)));
  assert.deepEqual([load.operation, load.rd, load.rs1, load.immediate],
    ["LD", "t4", "t0", BigInt(input.offset ?? 8)]);
  const conditional = decodeBJ(instruction(built, elf, branchPc, branchWord(branch)));
  assert.deepEqual([conditional.operation, conditional.rd, conditional.rs1, conditional.rs2, conditional.immediate],
    [branch.toUpperCase(), null, "t3", "t4", 12n]);
  assert.deepEqual(conditional.bytes, ["63", branch === "beq" ? "06" : "16", "de", "01"]);
  const { target, fallthrough } = pcRelative(conditional);
  assert.equal(target, matched);
  assert.equal(fallthrough, branchPc + 4n);
  const declared = elf.view.getBigUint64(elf.offset(Number(address)), true);
  assert.equal(declared, unsigned(input.loaded));

  const { vm, output, paused } = execute(built.elf, { debugEntry: addPc });
  assert.equal(paused, true);
  try {
    assert.equal(vm.read_pc(), addPc);
    const before = registers(vm);
    for (const [name, value] of Object.entries({
      t0: base, t1: input.a, t2: input.b, t3: 99, t4: 88, t5: 77, zero: 0,
    })) assert.equal(before[name], unsigned(value), name);

    const addPrediction=datapathPrediction(linkedEncoding(built,addPc),before,built);
    assert.equal(addPrediction.sum,unsigned(input.sum));
    assert.equal(datapathText(addPrediction).controls[3],"ALU result");
    const addModel = qualifyModel ? instructionCycleSchedule(add, Object.freeze(before)) : null;
    if (addModel) {
      assert.equal(addModel.length, 4);
      assert.equal(addModel[2].latches.aluResult, unsigned(input.sum));
      assert.equal(addModel[2].registerWrite, null);
      assert.equal(vm.read_pc(), addPc);
      assert.deepEqual(registers(vm), before);
    }
    vm.run_cycles(1);
    assert.equal(vm.read_pc(), ldPc);
    const afterAdd = registers(vm);
    assert.deepEqual(afterAdd, { ...before, t3: unsigned(input.sum) });
    assert.equal(afterAdd.t3, unsigned(before.t1 + before.t2));
    if (addModel) {
      assert.equal(addModel[3].registerWrite.value, afterAdd.t3);
      assert.equal(addModel[3].architecturalPc, vm.read_pc());
    }

    assert.equal(unsigned(afterAdd.t0 + load.immediate), address);
    const dataBytes = observedBytes(vm, address, 8);
    assert.ok(dataBytes.every(byte => byte !== null), "read mapped guest data");
    const actualMemory = wordFromBytes(dataBytes);
    assert.equal(actualMemory, declared);
    const loadPrediction=datapathPrediction(linkedEncoding(built,ldPc),afterAdd,built);
    assert.equal(loadPrediction.address,address);
    assert.equal(loadPrediction.initial,declared);
    assert.equal(datapathText(loadPrediction).controls[3],"Memory value");
    const loadModel = qualifyModel ? instructionCycleSchedule(load, Object.freeze(afterAdd), { address, value: declared }) : null;
    if (loadModel) {
      assert.equal(loadModel.length, 5);
      assert.equal(loadModel[2].latches.aluResult, address);
      assert.equal(loadModel[3].latches.memoryData, declared);
      assert.equal(loadModel[3].registerWrite, null);
      assert.equal(vm.read_pc(), ldPc);
      assert.deepEqual(registers(vm), afterAdd);
    }
    vm.run_cycles(1);
    assert.equal(vm.read_pc(), branchPc);
    const afterLoad = registers(vm);
    assert.deepEqual(afterLoad, { ...afterAdd, t4: unsigned(input.loaded) });
    assert.equal(afterLoad.t4, actualMemory);
    if (loadModel) {
      assert.equal(loadModel[4].registerWrite.value, afterLoad.t4);
      assert.equal(loadModel[4].architecturalPc, vm.read_pc());
    }
    assert.deepEqual(observedBytes(vm, address, 8), dataBytes);

    const branchPrediction=datapathPrediction(linkedEncoding(built,branchPc),afterLoad,built);
    assert.equal(branchPrediction.next,result?target:fallthrough);
    assert.equal(datapathText(branchPrediction).controls[4],"Off");
    const branchModel = qualifyModel ? instructionCycleSchedule(conditional, Object.freeze(afterLoad)) : null;
    if (branchModel) {
      assert.equal(branchModel.length, 3);
      assert.equal(branchModel[2].registerWrite, null);
      assert.equal(vm.read_pc(), branchPc);
      assert.deepEqual(registers(vm), afterLoad);
    }
    vm.run_cycles(1);
    const branchNext = vm.read_pc();
    if (branchModel) assert.equal(branchModel[2].architecturalPc, branchNext);
    assert.equal(branchNext, result ? target : fallthrough);
    assert.deepEqual(registers(vm), afterLoad);

    const assignment = instruction(built, elf, branchNext, result ? 0x00100f13n : 0x00000f13n);
    assert.equal(decodeRAdd(assignment), null);
    assert.equal(decodeBJ(assignment), null);
    assert.equal(decodeIS(assignment).operation, "ADDI");
    vm.run_cycles(1);
    const final = { ...afterLoad, t5: BigInt(result) };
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
    console.log("xv6", JSON.stringify(input), branch,
      "ADD PC", addPc.toString(16), "LD PC", ldPc.toString(16),
      "data address", address.toString(16), "memory", actualMemory.toString(16),
      "branch next PC", branchNext.toString(16), "inspect_result", checkpoint.toString(16),
      "t3", BigInt.asIntN(64, observed.t3).toString(), "t4", BigInt.asIntN(64, observed.t4).toString(),
      "t5", observed.t5.toString());
    return Number(observed.t5);
  } finally {
    vm.free();
  }
}

test("specified datapath worked programs observe ADD, LD and both BEQ paths", async () => {
  assert.equal(sourceFor(worked[0]), starter);
  for (const input of worked) await observe(input, "beq", input.result);
});

test("edited LD uses positive and negative offsets and actual linked data", async () => {
  for (const input of offsets) await observe(input, "beq", input.result);
});

test("BNE repair succeeds on all fresh inputs and unchanged BEQ fails every case", async () => {
  for (const input of repaired) {
    await observe(input, "bne", input.result);
    assert.notEqual(await observe(input, "beq", 1 - input.result), input.result);
  }
});

test("invalid load operand is rejected by the actual assembler", async () => {
  await assert.rejects(() => build(starter.replace("ld t4,8(t0)", "ld t4,4096(t0)"), lesson),
    /illegal operands|4096/i);
});

test("3.8 fresh model predictions agree with actual BNE and wrong BEQ instruction boundaries", async () => {
  for (const input of worked) await observe(input, "beq", input.result, true);
  for (const input of multicycleFresh) {
    await observe(input, "bne", input.result, true);
    assert.notEqual(await observe(input, "beq", 1 - input.result, true), input.result);
  }
});

test("datapath linked initial word requires the supported file-backed data section",async()=>{
  for (const section of [".bss",".text"]) {
    let source=starter.replace(".data\n",section+"\n");
    if (section===".bss") source=source.replace(".dword 23,12,19",".zero 24");
    const built=await build(source,lesson);
    const data=BigInt(readElf(built.elf).symbols.get("lesson_data").value);
    const [load]=resolveBreakpoints(built,{lines:[loadLine(source)]});
    const linked=linkedEncoding(built,load);
    const prediction=datapathPrediction(linked,{t0:data},built);
    assert.equal(prediction.address,data+8n);
    assert.equal(prediction.initial,null);
    assert.match(datapathText(prediction).stages[1],/No initial word/);
    if (section===".bss") {
      const {vm,paused}=execute(built.elf,{debugEntry:load});
      assert.ok(paused);
      try {
        assert.equal(vm.read_register(29),88n);
        vm.run_cycles(1);
        assert.equal(vm.read_register(29),0n);
        assert.equal(vm.read_pc(),load+4n);
      } finally {vm.free();}
    }
  }
});
