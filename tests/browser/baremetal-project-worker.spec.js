// Copyright © 2026 Christopher Snow
// Scoped positive #108 production worker build/link/file identity only;
// no learner route, controller UI, target activation or timer/trap test.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { readElf } from "../../site/course/elf.js";

const fixture = new URL("../fixtures/runtime-baremetal-qualification/boot-print/", import.meta.url);
const source = await readFile(new URL("lesson.s", fixture), "utf8");
const linker = await readFile(new URL("lab.ld", fixture), "utf8");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

test("12.1 exact visible files, LP64 bare-metal link and real result checkpoint", async ({ page }) => {
  test.setTimeout(90000);
  const cases = [
    { source, linker, expected: "Hello, UART!\n" },
    { source: source.replace("Hello, UART!", "RV64"), linker, expected: "RV64\n" },
  ];
  // Minimal same-origin test host; all worker/tool/runtime files remain real.
  await page.route("**/__technical_worker_test__", route => route.fulfill({
    contentType: "text/html", body: "<!doctype html><title>Technical worker test</title>",
  }));
  await page.goto("/__technical_worker_test__");
  const forbidden = [];
  page.on("request", req => {
    if (new URL(req.url()).pathname.endsWith("/course/bare-metal.ld")) forbidden.push(req.url());
  });
  const result = await page.evaluate(async cases => {
    const get = async path => {
      const response = await fetch(path);
      if (!response.ok) throw new Error(path);
      return new Uint8Array(await response.arrayBuffer());
    };
    const paths = {
      as: "/vendor/binutils/as-new.wasm", ld: "/vendor/binutils/ld-new.wasm",
      objdump: "/vendor/binutils/objdump.wasm", compiler: "/vendor/compiler/tcc.wasm",
      runtime: "/vendor/runtime/riscv_emu_rust_wasm_bg.wasm",
    };
    const prepared = Object.fromEntries(await Promise.all(
      Object.entries(paths).map(async ([name, path]) => [name, await get(path)]),
    ));
    prepared.script = "not the explicit lab.ld"; // cannot silently fall back.
    prepared.cacheKey = "technical-12.1-" + crypto.randomUUID();
    const results = [];
    for (const c of cases) {
      const worker = new Worker("/course/worker.js");
      try {
        results.push(await new Promise((resolve, reject) => {
          let built, serial = "", output = "";
          const timer = setTimeout(() => reject(new Error("12.1 worker timed out")), 30000);
          const fail = message => { clearTimeout(timer); reject(new Error(message)); };
          worker.onerror = e => fail(e.message);
          worker.onmessage = ({ data: msg }) => {
            if (msg.type === "error") fail(msg.message);
            if (msg.type === "built") built = {
              project: msg.project, program: msg.program, elf: Array.from(msg.elf),
              entry: msg.entry, lineOffset: msg.lineOffset, disassembly: msg.disassembly,
            };
            if (msg.type === "serial") serial += msg.text;
            if (msg.type === "output") output += msg.text;
            if (msg.type === "snapshot") {
              if (!built) return fail("no actual linked build");
              clearTimeout(timer);
              resolve({ built, serial, output, pc: msg.pc, registers: msg.state.registers, pauseId: msg.pauseId });
            }
            if (msg.type === "done") fail("terminated before requested result checkpoint");
          };
          worker.postMessage({
            source: c.source, linkerSource: c.linker,
            lesson: { id: "boot-print", kind: "program", language: "asm", target: "bare-metal", memory: "stack" },
            prepared, debug: true, startAtBreakpoint: true,
            breakpoints: { symbols: ["inspect_result"] }, requiredResult: true,
          });
        }));
      } finally { worker.terminate(); }
    }
    return results;
  }, cases);
  expect(forbidden).toEqual([]);
  expect(result).toHaveLength(cases.length);
  const seen = [];
  for (const [i, row] of result.entries()) {
    const c = cases[i], { project } = row.built, bytes = Uint8Array.from(row.built.elf);
    const elf = readElf(bytes);
    expect(project.target).toBe("bare-metal");
    expect(project.files).toEqual({ "lesson.s": c.source, "lab.ld": c.linker });
    expect(row.built.program).toBe(c.source);
    expect(row.built.lineOffset).toBe(0);
    expect(project.buildOptions.assemblerArgs).toEqual([
      "-march=rv64ima_zicsr_zifencei", "-mabi=lp64", "-mno-relax", "-g", "lesson.s", "-o", "hello.o",
    ]);
    expect(project.buildOptions.linkerArgs).toEqual([
      "--no-relax", "--require-defined=_start", "-T", "lab.ld", "hello.o", "-o", "hello.elf",
    ]);
    // Inspect the actual exported ELF; RISC-V e_flags uses bits 1-2 for
    // floating-point ABI and bit 0 for compressed instruction capability.
    expect(elf.view.getUint32(48, true) & 7).toBe(0);
    expect(elf.entry).toBe(0x80000000);
    expect(row.built.entry).toBe(elf.entry);
    expect(BigInt(row.pc)).toBe(BigInt(elf.symbols.get("inspect_result").value));
    expect(BigInt(row.registers.sp)).toBe(BigInt(elf.symbols.get("stack_top").value));
    expect(BigInt(row.registers.sp) % 16n).toBe(0n);
    expect(BigInt(row.registers.s0)).toBe(BigInt(row.registers.s1));
    expect(BigInt(row.registers.s0)).toBe(BigInt(elf.symbols.get("msg_end").value));
    const attributes = elf.sections.find(s => s.name === ".riscv.attributes");
    const attrText = new TextDecoder().decode(bytes.subarray(attributes.offset, attributes.offset + attributes.size));
    expect(attrText).toMatch(/rv64i\d+p\d+_m\d+p\d+_a\d+p\d+/);
    expect(attrText).toContain("_zicsr");
    expect(attrText).toContain("_zifencei");
    // At the true breakpoint the UART may still hold the last byte. Preserve
    // that observation; full serial drain/park and UI lifecycle are separate.
    expect([c.expected, c.expected.slice(0,-1)]).toContain(row.serial);
    expect(row.output).toBe(row.serial);
    expect(row.pauseId).toBeGreaterThan(0);
    const record = {
      case: i, sourceSHA256: sha(c.source), linkerSHA256: sha(c.linker), elfSHA256: sha(bytes),
      elfFlags: elf.view.getUint32(48, true), attributeArchitecture: attrText.match(/rv64[^\0]+/)[0],
      entry: row.built.entry, resultPC: row.pc, sp: row.registers.sp, s0: row.registers.s0,
      actualSerialAtResult: row.serial, outputCompleteAtResult: row.serial === c.expected,
      assemblerArgs: project.buildOptions.assemblerArgs, linkerArgs: project.buildOptions.linkerArgs,
    };
    console.log("ACTUAL_BAREMETAL_PROJECT " + JSON.stringify(record));
    seen.push(record.elfSHA256);
  }
  expect(new Set(seen).size).toBe(2);
});
