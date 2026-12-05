// Copyright © 2026 Christopher Snow
importScripts("../vendor/binutils/riscv64-linux-gnu-as.js");
const as = Module;
importScripts("../vendor/binutils/riscv64-linux-gnu-ld.js");
const ld = Module;

async function load(path, format) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path} (HTTP ${response.status}).`);
  return response[format]();
}

self.onmessage = async ({ data }) => {
  const source = typeof data === "string" ? data : data.source;
  const filename = typeof data === "string" ? "trip.s" : data.filename;
  try {
    const [{ buildProgram }, { pico2Uf2 }, assembler, linker, script, runtime] = await Promise.all([
      import("../build.js"), import("./uf2.js"),
      load("../vendor/binutils/as-new.wasm", "arrayBuffer"),
      load("../vendor/binutils/ld-new.wasm", "arrayBuffer"),
      load("./runtime.ld", "text"),
      load(data.multicore===true?"./runtime-multicore.o":"./runtime.o", "arrayBuffer"),
    ]);
    const { elf, diagnostics } = await buildProgram(
      source,
      { as: assembler, ld: linker, script, target: "pico2", objects: { "runtime.o": new Uint8Array(runtime) }, asmSources: data.asmSources, assemblerRelax: data.assemblerRelax, linkerRelax: data.linkerRelax },
      { as, ld },
      filename,
    );
    const firmware = pico2Uf2(elf);
    postMessage({ firmware, diagnostics, ...(data.asmSources ? {elf} : {}) }, [firmware.buffer, ...(data.asmSources ? [elf.buffer] : [])]);
  } catch (error) {
    postMessage({ error: error.message || String(error) });
  }
};
