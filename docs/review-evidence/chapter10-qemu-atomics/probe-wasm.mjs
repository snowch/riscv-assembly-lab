// Exercise the same complete 10.1 ELF on the pinned browser WASM core.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const root = new URL("../../../", import.meta.url);
const runtime = new URL("site/vendor/runtime/", root);
const glue = await readFile(new URL("riscv_emu_rust_wasm.js", runtime));
const wasm = await readFile(new URL("riscv_emu_rust_wasm_bg.wasm", runtime));
const elf = await readFile(process.argv[2]);
const symbols = JSON.parse(process.argv[3]);
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
assert.equal(sha(wasm), "cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976");

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  const result = await page.evaluate(async ({ glue, wasm, elf, symbols }) => {
    const { default: init, WasmRiscv } = await import(glue);
    await init({ module_or_path: new Uint8Array(wasm) });
    const vm = WasmRiscv.new();
    const read = (key) => {
      const error = new Uint8Array(1);
      const value = vm.load_doubleword(BigInt(symbols[key]), error);
      if (error[0] !== 0) throw new Error(`Reading ${key}: ${error[0]}`);
      return `0x${value.toString(16)}`;
    };
    try {
      vm.setup_program(new Uint8Array(elf));
      const entryPC = Number(vm.read_pc());
      const watch = new BigUint64Array([BigInt(symbols.inspect_result)]);
      const maxCycles = 10000;
      const reached = vm.run_until_breakpoints(watch, maxCycles);
      return {
        entryPC,
        maxCycles,
        reached,
        lastPC: Number(vm.read_pc()),
        hartID: Number(vm.read_register(8)),
        counter: read("counter"),
        ready: read("ready"),
        done: read("done"),
      };
    } finally {
      vm.free();
    }
  }, {
    glue: "data:text/javascript;base64," + glue.toString("base64"),
    wasm: [...wasm],
    elf: [...elf],
    symbols,
  });
  assert.equal(result.entryPC, symbols._start);
  assert.equal(result.reached, false);
  assert.ok([symbols.wait_ready, symbols.wait_ready + 4].includes(result.lastPC));
  assert.equal(result.hartID, 0);
  assert.equal(result.counter, "0x0");
  assert.equal(result.ready, "0x1");
  assert.equal(result.done, "0x0");
  console.log(JSON.stringify({
    chromium: browser.version(), wasmSHA256: sha(wasm), glueSHA256: sha(glue),
    elfSHA256: sha(elf), symbols, ...result,
  }));
} finally {
  await browser.close();
}
