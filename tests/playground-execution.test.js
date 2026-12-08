// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadLessons } from "../tools/course-data.js";
import { build, bootBareMetal, execute } from "../tools/course-runner.js";
import {
  makeProgram,
  readState,
  diagnosticLocation,
} from "../site/course/model.js";
import {
  importProject,
  newProject,
  projectContext,
} from "../site/playground/projects.js";

test("complete assembly projects execute their own entry and exit without instrumentation", async () => {
  const source = await readFile(
    new URL("../site/hello.s", import.meta.url),
    "utf8",
  );
  const context = projectContext({ ...newProject("program"), source });
  assert.equal(makeProgram(source, context).source, source);
  const built = await build(source, context);
  assert.equal(built.program, source);
  assert.equal(built.lineOffset, 0);
  assert.equal(built.end, 0);
  assert.ok(built.entry >= 0x10000);
  assert.ok(built.disassembly.length);
  assert.ok(built.disassembly.some((i) => i.address === built.entry));
  const output = execute(built.elf).output;
  assert.match(output, /Hello, RISC-V!/);
  assert.equal(readState(output), null);
  const location = diagnosticLocation(
    "program.s:3: Error: wrong instruction",
    source,
    context,
  );
  assert.equal(location.line, 3);
  assert.match(location.label, /main.s:3/);
});

test("full-program debugger pauses at the real entry before executing user instructions", async () => {
  const context = projectContext(newProject("program"));
  const built = await build(context.starter, context),
    paused = execute(built.elf, { debugEntry: built.entry });
  try {
    assert.equal(paused.paused, true);
    assert.equal(paused.vm.read_pc(), BigInt(built.entry));
    assert.equal(paused.vm.read_register(0), 0n);
    // xv6 does not promise initial temporary-register values for raw programs.
    paused.vm.run_cycles(1);
    assert.equal(paused.vm.read_register(5), 7n);
    assert.notEqual(paused.vm.read_pc(), BigInt(built.entry));
  } finally {
    paused.vm.free();
  }
});

test("a saved bare-metal project boots edited source directly and prints its total", async () => {
  const lesson = (await loadLessons()).find(
    ({ id }) => id === "boot-trip-computer",
  );
  const source = lesson.starter.replace(".word 12, 7, 23", ".word 19, 80, 1, 4");
  // Public Playground no longer exposes arbitrary bare-metal execution.
  assert.throws(()=>importProject(JSON.stringify({...newProject("program"),source,target:"bare-metal"})),/bare.?metal|external|typed/i);
  // Preserve the original positive technical calculation on the historical
  // corpus directly (not an activated Playground target).
  const built=await build(source,lesson);
  assert.equal(built.entry,0x80000000);
  assert.ok(built.park>built.entry);
  assert.equal(built.program,source);
  assert.equal(bootBareMetal(built), "Trip total: 104 km\n");

  await assert.rejects(
    build(source.replaceAll("park", "idle"), lesson),
    /Define park/,
  );
});

test("Meet the machine disassembles real ADDI instructions without changing the executable or other lessons", async () => {
  const starter = await readFile(new URL("../content/opening/meet-the-machine.s", import.meta.url), "utf8");
  const context = { kind: "program", language: "asm" };
  const built = await build(starter, { ...context, id: "meet-the-machine" });
  const previousDisplay = await build(starter, { ...context, id: "program-structure" });
  assert.deepEqual(built.elf, previousDisplay.elf);
  assert.deepEqual(built.disassembly.map(row => row.text.replace(/\s+/g, " ")), [
    "addi t0,zero,3", "addi t1,zero,4", "add t2,t0,t1",
    "addi a0,zero,0", "addi a7,zero,2", "ecall",
  ]);
  assert.match(previousDisplay.disassembly[0].text, /^li\s+t0,3$/);
  assert.deepEqual(built.disassembly.map(row => [row.address, row.sourceLine, row.bytes]),
    previousDisplay.disassembly.map(row => [row.address, row.sourceLine, row.bytes]));
  assert.equal(built.disassembly[0].bytes, "93 02 30 00");
});

test("the machine-state lesson observes genuine xv6 PCs and register transitions", async () => {
  const starter = await readFile(
    new URL("../content/opening/meet-the-machine.s", import.meta.url),
    "utf8",
  );
  const context = projectContext({ ...newProject("program"), source: starter });
  const cases = [
    [3, 4, 7],
    [3, 9, 12],
    [6, 2, 8],
    [0, 5, 5],
    [8, 0, 8],
  ];
  for (const [left, right, sum] of cases) {
    const source = starter
      .replace("t0, x0, 3", "t0, x0, " + left)
      .replace("t1, x0, 4", "t1, x0, " + right);
    const built = await build(source, context);
    assert.equal(built.program, source);
    const paused = execute(built.elf, { debugEntry: built.entry });
    assert.equal(paused.paused, true);
    const { vm } = paused;
    try {
      const changes = [BigInt(left), BigInt(right), BigInt(sum)];
      const registerValues = () => [5, 6, 7].map((register) => vm.read_register(register));
      const expected = registerValues();
      for (let step = 0; step < 4; step++) {
        const instruction = built.disassembly[step];
        assert.equal(vm.read_pc(), BigInt(instruction.address));
        assert.equal(instruction.address, built.entry + 4 * step);
        assert.equal(instruction.sourceLine, 5 + step);
        assert.equal(vm.read_register(0), 0n);
        assert.deepEqual(registerValues(), expected);
        if (step < 3) {
          vm.run_cycles(1);
          expected[step] = changes[step];
        }
      }
    } finally {
      vm.free();
    }
    const { output } = execute(built.elf);
    assert.match(
      output.replaceAll("\r", ""),
      /\$ workbench; echo __COURSE_DONE__\n__COURSE_DONE__/,
    );
  }
});

test("source-to-machine observes actual pseudo-instruction expansion, bytes and register state", async () => {
  const starter = await readFile(
    new URL("../content/opening/source-to-machine.s", import.meta.url),
    "utf8",
  );
  const lesson = { id: "source-to-machine", kind: "program", language: "asm" };
  for (const [constant, count] of [[4097, 2], [31, 1], [2048, 2], [0, 1], [-1, 1], [2047, 1], [8193, 2]]) {
    const source = starter.replace("4097", String(constant));
    const built = await build(source, lesson);
    assert.equal(built.program, source);
    assert.equal(built.end, 0);
    assert.ok(built.objectBytes > 0);
    const elf = new DataView(built.elf.buffer, built.elf.byteOffset, built.elf.byteLength);
    assert.deepEqual(built.elfMetadata, {
      entry: Number(elf.getBigUint64(24, true)),
      elfClass: elf.getUint8(4),
      machine: elf.getUint16(18, true),
    });
    assert.equal(built.entry, built.elfMetadata.entry);
    const expansion = built.disassembly.filter((instruction) => instruction.sourceLine === 5);
    assert.equal(expansion.length, count);
    if (constant === 4097) {
      assert.deepEqual(expansion.map((i) => i.bytes), ["b7 12 00 00", "9b 82 12 00"]);
    } else if (constant === 31) {
      assert.equal(expansion[0].bytes, "93 02 f0 01");
    }
    for (const row of built.disassembly) {
      const start = Number(elf.getBigUint64(32, true));
      const stride = elf.getUint16(54, true);
      const segment = Array.from({ length: elf.getUint16(56, true) }, (_, index) => start + index * stride)
        .find((offset) => elf.getUint32(offset, true) === 1 &&
          row.address >= Number(elf.getBigUint64(offset + 16, true)) &&
          row.address < Number(elf.getBigUint64(offset + 16, true) + elf.getBigUint64(offset + 32, true)));
      assert.notEqual(segment, undefined);
      const fileOffset = Number(elf.getBigUint64(segment + 8, true)) +
        row.address - Number(elf.getBigUint64(segment + 16, true));
      const expectedBytes = [...built.elf.subarray(fileOffset, fileOffset + 4)]
        .map((byte) => byte.toString(16).padStart(2, "0")).join(" ");
      assert.equal(row.bytes, expectedBytes);
    }
    const paused = execute(built.elf, { debugEntry: built.entry });
    const { vm } = paused;
    try {
      for (let i = 0; i < count + 2; i++) {
        assert.equal(vm.read_pc(), BigInt(built.disassembly[i].address));
        vm.run_cycles(1);
        if (constant === 4097 && i === 0) assert.equal(vm.read_register(5), 4096n);
        if (i === count - 1) assert.equal(BigInt.asIntN(64, vm.read_register(5)), BigInt(constant));
      }
      assert.equal(vm.read_pc(), BigInt(built.disassembly[count + 2].address));
      assert.equal(BigInt.asIntN(64, vm.read_register(6)), BigInt(constant));
      assert.equal(vm.read_register(7), BigInt(constant + 1));
    } finally {
      vm.free();
    }
  }
});
