// Copyright © 2026 Christopher Snow
// Scoped positive #108 production worker build/link/file/park lifecycle;
// no learner route, controller UI, target activation or timer/trap test.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { readElf } from "../../site/course/elf.js";

const fixture = new URL("../fixtures/runtime-baremetal-qualification/boot-print/", import.meta.url);
const source = await readFile(new URL("lesson.s", fixture), "utf8");
const linker = await readFile(new URL("lab.ld", fixture), "utf8");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

test("12.1 exact visible files, LP64 link, real checkpoint and full normal UART park completion", async ({ page }) => {
  test.setTimeout(90000);
  const cases = [
    { mode: "step-continue", source, linker, expected: "Hello, UART!\n" },
    { mode: "step-park", source: source.replace("Hello, UART!", "RV64"), linker, expected: "RV64\n" },
    { mode: "continue-empty", source: source.replace("Hello, UART!\\n", ""), linker, expected: "" },
    { mode: "cancel", source: source.replace("Hello, UART!", "RV64"), linker, expected: "RV64\n" },
    { mode: "cancel-preparation", source, linker, expected: "Hello, UART!\n" },
    { mode: "fresh-reset", source: source.replace("Hello, UART!", "A"), linker, expected: "A\n" },
    { mode: "literal-bytes", source: source.replace('.ascii "Hello, UART!\\n"', ".byte 0x41,0x0a"), linker, expected: "A\n" },
    { mode: "crlf", source: source.replace('.ascii "Hello, UART!\\n"', ".byte 0x41,0x0d,0x0a"), linker, expected: "A\r\n" },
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
          let built, serial = "", output = "", snapshot, stepped, park, firstPause,
              uartObservation={observedBytes:0,supported:true},
              cancel = false, lateObservations = 0;
          const timer = setTimeout(() => reject(new Error("12.1 worker timed out")), 30000);
          const fail = message => { clearTimeout(timer); reject(new Error(message)); };
          const result = () => ({
            built, serial, output, snapshot, stepped, firstPause, park, uartObservation,
            cancelled: cancel, lateObservations,
          });
          worker.onerror = e => fail(e.message);
          worker.onmessage = ({ data: msg }) => {
            // Stop is actual worker termination, not a pretend output clear.
            // A cancellation must not produce any later observation or success.
            if (cancel) {
              if (["built", "snapshot", "serial", "output", "park", "done", "error"].includes(msg.type))
                lateObservations++;
              return;
            }
            if (msg.type === "error") return fail(msg.message);
            if (c.mode === "cancel-preparation" && msg.type === "phase" && msg.phase === "loading") {
              cancel = true;
              worker.terminate();
              setTimeout(() => { clearTimeout(timer); resolve(result()); }, 100);
              return;
            }
            if (msg.type === "built") built = {
              project: msg.project, program: msg.program, elf: Array.from(msg.elf),
              entry: msg.entry, lineOffset: msg.lineOffset, disassembly: msg.disassembly,
              symbols: msg.symbols,
            };
            if (msg.type === "serial") serial += msg.text;
            if (msg.type === "output") {output += msg.text; uartObservation=msg.uartObservation;}
            if (msg.type === "park") park = msg;
            if (msg.type === "snapshot") {
              if (!built) return fail("no actual linked build");
              const target = built.symbols.find(s => s.name === "inspect_result").address;
              const next = built.symbols.find(s => s.name === "next").address;
              if (c.mode === "step-continue" && !firstPause) {
                if (BigInt(msg.pc) !== BigInt(next)) return fail("wrong ordinary step start");
                firstPause = { pc: msg.pc, pauseId: msg.pauseId };
                worker.postMessage({ action: "step" });
                return;
              }
              if (c.mode === "step-continue" && !stepped) {
                if (!msg.trace || BigInt(msg.trace.from) !== BigInt(next) ||
                    BigInt(msg.pc) !== BigInt(next) + 4n)
                  return fail("ordinary real Step did not follow linked nonempty branch");
                stepped = { pc: msg.pc, pauseId: msg.pauseId, trace: msg.trace };
                worker.postMessage({ action: "breakpoints", selection: { symbols: ["inspect_result"] } });
                worker.postMessage({ action: "continue" });
                return;
              }
              if (BigInt(msg.pc) !== BigInt(target) || snapshot)
                return fail("unexpected or duplicate result checkpoint");
              snapshot = {
                pc: msg.pc, registers: msg.state.registers, pauseId: msg.pauseId,
                serial, output, uartObservation,
              };
              if (c.mode === "cancel") {
                cancel = true;
                worker.terminate();
                setTimeout(() => { clearTimeout(timer); resolve(result()); }, 100);
              } else {
                worker.postMessage({ action: c.mode === "step-park" ? "step" : "continue" });
              }
            }
            if (msg.type === "done") {
              if (!snapshot || !park) return fail("terminated before actual result/park boundaries");
              clearTimeout(timer);
              resolve(result());
            }
          };
          worker.postMessage({
            source: c.source, linkerSource: c.linker,
            lesson: { id: "boot-print", kind: "program", language: "asm", target: "bare-metal", memory: "stack" },
            prepared, debug: true, startAtBreakpoint: true,
            breakpoints: { symbols: [c.mode === "step-continue" ? "next" : "inspect_result"] },
            requiredResult: c.mode !== "step-continue",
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
    const c = cases[i];
    if (c.mode === "cancel-preparation") {
      expect(row.cancelled).toBe(true);
      expect(row.lateObservations).toBe(0);
      expect(row.built).toBeUndefined();
      expect(row.snapshot).toBeUndefined();
      expect(row.park).toBeUndefined();
      expect(row.serial).toBe("");
      console.log("ACTUAL_BAREMETAL_PROJECT_LIFECYCLE " + JSON.stringify({
        case: i, mode: c.mode, sourceSHA256: sha(c.source), linkerSHA256: sha(c.linker),
        cancelled: true, lateObservations: row.lateObservations, actualSerialAtCompletionOrStop: row.serial,
      }));
      continue;
    }
    const { project } = row.built, bytes = Uint8Array.from(row.built.elf);
    const elf = readElf(bytes), snapshot = row.snapshot;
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
    expect(elf.view.getUint32(48, true) & 7).toBe(0);
    expect(elf.entry).toBe(0x80000000);
    expect(row.built.entry).toBe(elf.entry);
    expect(BigInt(snapshot.pc)).toBe(BigInt(elf.symbols.get("inspect_result").value));
    expect(BigInt(snapshot.registers.sp)).toBe(BigInt(elf.symbols.get("stack_top").value));
    expect(BigInt(snapshot.registers.sp) % 16n).toBe(0n);
    expect(BigInt(snapshot.registers.s0)).toBe(BigInt(snapshot.registers.s1));
    const linkedMessageEnd = elf.symbols.get("msg_end")?.value;
    // GNU may drop the zero-sized rodata section and its local symbols in
    // the empty case. Observe actual pointer equality and empty UART instead.
    if (c.expected || linkedMessageEnd !== undefined)
      expect(BigInt(snapshot.registers.s0)).toBe(BigInt(linkedMessageEnd));
    const attributes = elf.sections.find(s => s.name === ".riscv.attributes");
    const attrText = new TextDecoder().decode(bytes.subarray(attributes.offset, attributes.offset + attributes.size));
    expect(attrText).toMatch(/rv64i\d+p\d+_m\d+p\d+_a\d+p\d+/);
    expect(attrText).toContain("_zicsr");
    expect(attrText).toContain("_zifencei");
    // The actual pause is preserved before further cycles drain the UART.
    expect([c.expected, c.expected.slice(0,-1)]).toContain(snapshot.serial);
    expect(snapshot.output).toBe(snapshot.serial);
    expect(snapshot.uartObservation).toEqual({observedBytes:snapshot.serial.length,supported:true});
    expect(snapshot.pauseId).toBeGreaterThan(0);
    if (c.mode === "step-continue") {
      expect(BigInt(row.firstPause.pc)).toBe(BigInt(elf.symbols.get("next").value));
      expect(BigInt(row.stepped.pc)).toBe(BigInt(row.firstPause.pc) + 4n);
      expect(row.stepped.pauseId).toBeGreaterThan(row.firstPause.pauseId);
      expect(snapshot.pauseId).toBeGreaterThan(row.stepped.pauseId);
    }
    if (c.mode === "cancel") {
      expect(row.cancelled).toBe(true);
      expect(row.lateObservations).toBe(0);
      expect(row.park).toBeUndefined();
      expect(row.serial).toBe(snapshot.serial);
    } else {
      expect(row.cancelled).toBe(false);
      expect(row.serial).toBe(c.expected);
      expect(row.output).toBe(c.expected);
      expect(row.uartObservation).toEqual({observedBytes:c.expected.length,supported:true});
      const park = BigInt(elf.symbols.get("park").value);
      expect(BigInt(row.park.arrivalPC)).toBe(park);
      expect([park, park + 4n]).toContain(BigInt(row.park.afterPC));
      expect(row.park.drainCycles).toBe(1000);
    }
    const record = {
      case: i, mode: c.mode, sourceSHA256: sha(c.source), linkerSHA256: sha(c.linker), elfSHA256: sha(bytes),
      elfFlags: elf.view.getUint32(48, true), attributeArchitecture: attrText.match(/rv64[^\0]+/)[0],
      entry: row.built.entry, resultPC: snapshot.pc, pauseId: snapshot.pauseId,
      sp: snapshot.registers.sp, s0: snapshot.registers.s0,
      linkedMessageEnd: linkedMessageEnd ?? null,
      actualSerialAtResult: snapshot.serial, actualSerialAtCompletionOrStop: row.serial,
      uartAtResult:snapshot.uartObservation, uartAtCompletionOrStop:row.uartObservation,
      step: row.stepped, park: row.park, cancelled: row.cancelled, lateObservations: row.lateObservations,
      assemblerArgs: project.buildOptions.assemblerArgs, linkerArgs: project.buildOptions.linkerArgs,
    };
    console.log("ACTUAL_BAREMETAL_PROJECT_LIFECYCLE " + JSON.stringify(record));
    seen.push(record.elfSHA256);
  }
  expect(seen[1]).toBe(seen[3]); // identical visible input before real cancellation.
  expect(new Set(seen.slice(0,5)).size).toBe(4);
  // The literal and ASCII A+newline may link to the very same ELF bytes;
  // exact visible source identity is separately asserted above.
});
