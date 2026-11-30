// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { build, load } from "../tools/course-runner.js";
import * as runtime from "../site/vendor/runtime/riscv_emu_rust_wasm.js";
import { createXv6 } from "../site/xv6-checkpoint.mjs";
import { replaceGuestFile } from "../site/filesystem.js";

const [kernel, disk, runtimeBytes, bytes] = await Promise.all([
  load("images/kernel"), load("images/fs.img"),
  load("vendor/runtime/riscv_emu_rust_wasm_bg.wasm"), load("images/boot-checkpoint.bin"),
]);
const metadata = JSON.parse(await readFile(new URL("../site/images/boot-checkpoint.json", import.meta.url)));
const checkpoint = { metadata, bytes };
const lesson = { kind: "program", language: "asm", id: "hello-world" };
const source = await readFile(new URL("../site/hello.s", import.meta.url), "utf8");

const drain = vm => {
  let result = "";
  for (let c; (c = vm.get_output()) !== 0;) result += String.fromCharCode(c);
  return result.replaceAll("\r", "");
};
function until(vm, ending) {
  let output = "";
  for (let count = 0; count < 1200; count++) {
    vm.run_cycles(100000);
    output += drain(vm);
    if (output.endsWith(ending)) return output;
  }
  throw Error("No expected guest output: " + output.slice(-500));
}
function command(vm, text) {
  for (const byte of new TextEncoder().encode(text + "\n")) vm.put_input(byte);
  return until(vm, "$ ");
}
async function machine(elf, template = checkpoint) {
  return createXv6(runtime, {
    kernel, disk, runtimeBytes, checkpoint: template,
    runDisk: replaceGuestFile(disk, "workbench", elf),
  });
}

test("restored and cold xv6 execute edited complete ELFs and isolate disk writes", async () => {
  const first = await build(source, lesson);
  const edited = await build(source.replace("Hello, RISC-V!", "Different output!"), lesson);
  assert.notDeepEqual(first.elf, edited.elf);
  for (const [built, expected, template, restored] of [
    [first, "Hello, RISC-V!", null, false],
    [first, "Hello, RISC-V!", checkpoint, true],
    [edited, "Different output!", checkpoint, true],
  ]) {
    const start = performance.now();
    const result = await machine(built.elf, template);
    const { vm } = result;
    try {
      assert.equal(result.restored, restored);
      const boot = until(vm, "$ ");
      console.log(restored ? "checkpoint-to-shell ms" : "cold-to-shell ms", Math.round(performance.now() - start));
      assert.match(boot, /init: starting sh/);
      assert.match(command(vm, "workbench"), new RegExp(expected));
      // A checkpoint saved after file I/O must be forbidden.
      assert.throws(() => vm.boot_checkpoint(), /Disk already accessed or busy/);
      const before = command(vm, "cat checkpointfile");
      assert.match(before, /cannot open/);
      assert.match(command(vm, "echo isolated > checkpointfile"), /echo isolated/);
      assert.match(command(vm, "cat checkpointfile"), /\nisolated\n/);
    } finally {
      vm.free();
    }
  }
});

test("restored machines produce the same real instruction checkpoint as cold boot", async () => {
  const built = await build(source, lesson);
  const observed = [];
  for (const template of [null, checkpoint]) {
    const { vm } = await machine(built.elf, template);
    try {
      until(vm, "$ ");
      for (const byte of new TextEncoder().encode("workbench\n")) vm.put_input(byte);
      let found = false;
      for (let i = 0; i < 100 && !found; i++)
        found = vm.run_until_breakpoints(new BigUint64Array([BigInt(built.entry)]), 100000);
      assert.ok(found);
      const initial = vm.read_pc();
      assert.equal(initial, BigInt(built.entry));
      vm.run_cycles(1);
      observed.push([vm.read_pc(), vm.read_register(10), vm.read_register(2)]);
    } finally {
      vm.free();
    }
  }
  assert.deepEqual(observed[0], observed[1]);
});

test("missing or incompatible snapshot falls back to a pristine cold machine", async () => {
  const built = await build(source, lesson);
  const corrupted = new Uint8Array(bytes);
  corrupted[0] ^= 1;
  for (const invalid of [
    null,
    { metadata, bytes: corrupted },
    { metadata: { ...metadata, runtime: "wrong" }, bytes },
    { metadata: { ...metadata, kernel: "wrong" }, bytes },
    { metadata: { ...metadata, disk: "wrong" }, bytes },
    { metadata: { ...metadata, pc: "bad" }, bytes },
    { metadata: { ...metadata, pc: "0x1" }, bytes },
  ]) {
    const { vm, restored } = await machine(built.elf, invalid);
    try {
      assert.equal(restored, false);
      assert.notEqual(vm.read_pc(), BigInt(metadata.pc));
    } finally {
      vm.free();
    }
  }
});
