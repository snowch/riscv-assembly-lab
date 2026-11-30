// Copyright © 2026 Christopher Snow
// Release-bound, optional checkpoint. An absent/mismatched snapshot uses
// precisely the same clean cold boot as before. Never reuse a learner machine.
const hash = async (bytes) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (byte) => byte.toString(16).padStart(2, "0")).join("");

export async function loadCheckpoint() {
  try {
    const [manifest, binary] = await Promise.all([
      fetch(new URL("images/boot-checkpoint.json", import.meta.url)),
      fetch(new URL("images/boot-checkpoint.bin", import.meta.url)),
    ]);
    if (!manifest.ok || !binary.ok) return null;
    return {
      metadata: await manifest.json(),
      bytes: new Uint8Array(await binary.arrayBuffer()),
    };
  } catch {
    return null;
  }
}

export async function createXv6(runtime, { kernel, disk, runtimeBytes, checkpoint, runDisk }) {
  try {
    if (checkpoint && typeof runtime.WasmRiscv.restore_boot_checkpoint === "function") {
      const { metadata, bytes } = checkpoint;
      if (metadata.schema === 1 && metadata.point === "fsinit" &&
          metadata.bytes === bytes.byteLength && bytes.byteLength <= 4 * 1024 * 1024 &&
          typeof metadata.pc === "string" && /^0x[0-9a-f]+$/i.test(metadata.pc) &&
          runDisk.byteLength === disk.byteLength &&
          metadata.checkpoint === await hash(bytes) &&
          metadata.kernel === await hash(kernel) &&
          metadata.disk === await hash(disk) &&
          metadata.runtime === await hash(runtimeBytes)) {
        const expectedPc = BigInt(metadata.pc);
        const vm = runtime.WasmRiscv.restore_boot_checkpoint(bytes, runDisk);
        let keep = false;
        try {
          keep = vm.read_pc() === expectedPc;
          if (keep) return { vm, restored: true };
        } finally {
          if (!keep) vm.free();
        }
      }
    }
  } catch {
    // This is an optional optimization. The pristine cold path remains
    // available for browsers without hashing, and for mismatched assets.
  }
  const vm = runtime.WasmRiscv.new();
  vm.setup_program(kernel);
  vm.setup_filesystem(runDisk);
  return { vm, restored: false };
}
