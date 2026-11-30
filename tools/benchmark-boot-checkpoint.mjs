// Copyright © 2026 Christopher Snow
// Wall-clock boot-to-shell benchmark; not an ISA or cycle-timing measurement.
import { readFile } from "node:fs/promises";
import * as runtime from "../site/vendor/runtime/riscv_emu_rust_wasm.js";
import { createXv6 } from "../site/xv6-checkpoint.mjs";
const site = new URL("../site/", import.meta.url);
const load = (path) => readFile(new URL(path, site));
const [runtimeBytes, kernel, disk, bytes, manifest] = await Promise.all([
  load("vendor/runtime/riscv_emu_rust_wasm_bg.wasm"),
  load("images/kernel"), load("images/fs.img"), load("images/boot-checkpoint.bin"),
  load("images/boot-checkpoint.json"),
]);
await runtime.default({ module_or_path: runtimeBytes });
const checkpoint = { metadata: JSON.parse(manifest), bytes };
const samples = { cold: [], checkpoint: [] };
async function run(restored, record) {
  const start = performance.now();
  const result = await createXv6(runtime, {
    kernel, disk, runtimeBytes, runDisk: disk,
    checkpoint: restored ? checkpoint : null,
  });
  const { vm } = result;
  try {
    if (result.restored !== restored) throw Error("Unexpected startup path");
    let serial = "";
    for (let i = 0; i < 1200; i++) {
      vm.run_cycles(100000);
      for (let byte; (byte = vm.get_output()) !== 0;) serial += String.fromCharCode(byte);
      if (serial.endsWith("$ ")) {
        if (record) samples[restored ? "checkpoint" : "cold"].push(Math.round(performance.now() - start));
        return;
      }
    }
    throw Error("Guest did not reach shell");
  } finally {
    vm.free();
  }
}
await run(false, false);
await run(true, false);
for (let i = 0; i < 5; i++) {
  await run(i % 2 === 0, true);
  await run(i % 2 !== 0, true);
}
for (const [path, ms] of Object.entries(samples)) {
  const sorted = [...ms].sort((a,b) => a-b);
  console.log(path, { samplesMs: ms, medianMs: sorted[2] });
}
