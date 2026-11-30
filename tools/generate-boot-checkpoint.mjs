// Copyright © 2026 Christopher Snow
// Build once from the real, matching emulator and kernel; no learner code.
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import init, { WasmRiscv } from "../site/vendor/runtime/riscv_emu_rust_wasm.js";

const site = new URL("../site/", import.meta.url);
const load = (path) => readFile(new URL(path, site));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const [runtime, kernel, disk] = await Promise.all([
  load("vendor/runtime/riscv_emu_rust_wasm_bg.wasm"),
  load("images/kernel"),
  load("images/fs.img"),
]);
await init({ module_or_path: runtime });
const vm = WasmRiscv.new();
try {
  vm.setup_program(kernel);
  vm.setup_filesystem(disk);
  const missing = new Uint8Array(1);
  const pc = vm.get_address_of_symbol("fsinit", missing);
  if (missing[0] || pc === 0n) throw Error("Kernel has no fsinit symbol");
  let reached = false;
  for (let attempt = 0; attempt < 100 && !reached; attempt++)
    reached = vm.run_until_breakpoints(new BigUint64Array([pc]), 1000000);
  if (!reached || vm.read_pc() !== pc) throw Error("fsinit was not reached");
  // Boot messages were produced by the actual kernel but are not replayed as
  // live observations. No input has been supplied.
  while (vm.get_output() !== 0) {}
  const checkpoint = vm.boot_checkpoint();
  const metadata = {
    schema: 1,
    point: "fsinit",
    pc: "0x" + pc.toString(16),
    runtime: hash(runtime),
    kernel: hash(kernel),
    disk: hash(disk),
    checkpoint: hash(checkpoint),
    bytes: checkpoint.length,
  };
  const manifest = JSON.stringify(metadata, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    const [committed, committedManifest] = await Promise.all([
      load("images/boot-checkpoint.bin"), load("images/boot-checkpoint.json"),
    ]);
    if (!Buffer.from(checkpoint).equals(committed) || committedManifest.toString() !== manifest)
      throw Error("Boot checkpoint differs from the real regenerated checkpoint");
    console.log("Verified reproducible xv6 boot checkpoint");
  } else {
    await writeFile(new URL("images/boot-checkpoint.bin", site), checkpoint);
    await writeFile(new URL("images/boot-checkpoint.json", site), manifest);
    console.log(metadata);
  }
} finally {
  vm.free();
}
