import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const authoredHead = "495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4";
const web = process.argv[2];
assert.ok(web, "Pass the prototype wasm-bindgen output directory");
const gnu = process.env.RISCV_GNU_PREFIX ?? "riscv64-linux-gnu-";
const run = (tool, ...args) => execFileSync(tool, args);
const sourceInput = (unit, filename) =>
  run("git", "show", `${authoredHead}:content/chapter-10/${unit}/${filename}`);
const hash = (data) => createHash("sha256").update(data).digest("hex");
const wasm = readFileSync(join(web, "riscv_emu_rust_wasm_bg.wasm"));
const glue = readFileSync(join(web, "riscv_emu_rust_wasm.js"));
const linker = sourceInput("two-harts-shared-word", "lab.ld");
const folder = mkdtempSync(join(tmpdir(), "chapter-x-elf-"));

function build(id, source, extra = {}) {
  const path = (name) => join(folder, name);
  writeFileSync(path("lesson.s"), source);
  writeFileSync(path("lab.ld"), linker);
  run(gnu + "as", "-march=rv64ima_zicsr_zifencei", "-mabi=lp64", "-mno-relax",
    "-o", path("lab.o"), path("lesson.s"));
  run(gnu + "ld", "--no-relax", "-T", path("lab.ld"), "-o", path("lab.elf"), path("lab.o"));
  const elf = readFileSync(path("lab.elf"));
  const symbols = Object.fromEntries(run(gnu + "nm", "-n", path("lab.elf")).toString()
    .split("\n").map((line) => line.match(/^([0-9a-f]+)\s+\w\s+(\S+)$/))
    .filter(Boolean).map(([, addr, name]) => [name, Number.parseInt(addr, 16)]));
  const disassembly = run(gnu + "objdump", "-d", "-M", "no-aliases", path("lab.elf")).toString();
  if (id === "fence-i") {
    const headers = run(gnu + "readelf", "-lW", path("lab.elf")).toString();
    const load = headers.split("\n").map(line => line.trim().split(/\s+/)).find(fields =>
      fields[0] === "LOAD" && BigInt(symbols.target) >= BigInt(fields[2]) &&
      BigInt(symbols.target) + 4n <= BigInt(fields[2]) + BigInt(fields[5]));
    assert.ok(load && load.slice(6, -1).join("").includes("E"), "actual target lies in linked executable LOAD");
    extra.loadSegment = load.join(" ");
  }
  const ops = [...disassembly.matchAll(/^\s*([0-9a-f]+):\s+([0-9a-f]{8})\s+(\S+)\s+([^\n]*)$/gm)]
    .map(([, pc, word, op, operands]) => ({ pc: Number.parseInt(pc, 16), word, op, operands }));
  return { id, symbols, ops, elf: [...elf], elfSHA256: hash(elf), sourceSHA256: hash(source), ...extra };
}

const projects = [];
try {
  const ramFixture = readFileSync(new URL("./ram-boundary.s", import.meta.url), "utf8");
  projects.push(build("oversize-elf", ramFixture.replace(".equ BSS_BYTES,8", ".equ BSS_BYTES,4194304")));
  for (const [access, kind] of [[0, "store"], [1, "load"], [2, "fetch"]]) {
    const source = ramFixture.replace(".equ ACCESS,0", `.equ ACCESS,${access}`);
    projects.push(build("ram-boundary", source, { kind }));
  }
  const spans = readFileSync(new URL("./reservation-spans.s", import.meta.url), "utf8");
  for (const kind of [0, 1, 2, 3, 4]) {
    projects.push(build("reservation-spans", spans.replace(".equ CASE,0", `.equ CASE,${kind}`), { kind }));
  }
  const atomicEdges = readFileSync(new URL("./atomic-edges.s", import.meta.url), "utf8");
  for (const width of [4, 8]) {
    for (const mode of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      const source = atomicEdges.replace(".equ WIDTH,8", `.equ WIDTH,${width}`)
        .replace(".equ MODE,0", `.equ MODE,${mode}`);
      projects.push(build("atomic-edges", source, { width, mode }));
    }
  }
  projects.push(build("independence", readFileSync(new URL("./hart-independence.s", import.meta.url))));
  for (const initial of [0, 7, -1]) {
    const original = sourceInput("two-harts-shared-word", "lesson.s").toString();
    projects.push(build("lost-update", original.replace("counter: .dword 0", `counter: .dword ${initial}`),
      { initial }));
  }
  for (const [initial, count] of [[0, 0], [0, 1], [0, 5], [0, 17], [7, 3], [-1, 1]]) {
    const original = sourceInput("atomic-add", "lesson.s").toString();
    const source = original.replace("counter: .dword 0", `counter: .dword ${initial}`)
      .replace(".equ COUNT,1", `.equ COUNT,${count}`);
    projects.push(build("atomic-add", source, { initial, count }));
  }
  const vectors = [[0, 0], [0, 1], [0, 5], [0, 17], [7, 3], [-1, 1]];
  function synchronization(unit, file, mode, role, initial, count, increment = 1, missingRelease = false) {
    const original = sourceInput(unit, file).toString();
    let source = original.replace("counter: .dword 0", `counter: .dword ${initial}`)
      .replace(".equ COUNT,1", `.equ COUNT,${count}`);
    if (increment !== 1) {
      if (mode === "lrsc") source = source.replace("addi t3,t2,1", `addi t3,t2,${increment}`);
      if (mode === "lock") source = source.replace("        addi t2,t2,1", `        addi t2,t2,${increment}`);
      if (mode === "amo") source = source.replace("amoadd.d.aqrl t2,t6,(s1)",
        `li t5,${increment}\n        amoadd.d.aqrl t2,t5,(s1)`);
    }
    if (missingRelease) source = source.replace("amoswap.w.rl zero,zero,(s5)", "nop # deliberately omitted release");
    projects.push(build("synchronization", source, { mode, role, initial, count, increment, missingRelease,
      single: file === "lesson-single-hart.s" }));
  }
  for (const initial of [0, 7, -1]) {
    synchronization("reservation-retry", "lesson-single-hart.s", "lrsc", "chapter10.2-single", initial, 1);
  }
  for (const [initial, count] of vectors) {
    synchronization("reservation-retry", "lesson.s", "lrsc", "chapter10.2-dual", initial, count);
    synchronization("lock-acquire-release", "lesson.s", "lock", "chapter10.4-lock", initial, count);
  }
  synchronization("lock-acquire-release", "lesson.s", "lock", "chapter10.4-lock", 0, 5, 3);
  synchronization("lock-acquire-release", "lesson.s", "lock", "chapter10.4-omitted-release", 0, 1, 1, true);
  synchronization("shared-counter-repair", "lesson.s", "broken", "chapter10.8-broken", 0, 1);
  synchronization("shared-counter-repair", "lesson-scaffold.s", "scaffold", "chapter10.8-scaffold", 0, 1);
  for (const [mode, file] of [["amo", "lesson-atomic-reference.s"], ["lrsc", "lesson-lr-reference.s"]]) {
    for (const [initial, count] of vectors) {
      synchronization("shared-counter-repair", file, mode, `chapter10.8-${mode}`, initial, count);
    }
    synchronization("shared-counter-repair", file, mode, `chapter10.8-${mode}`, 0, 5, 3);
  }
  const fenceSource = sourceInput("fence-i-local", "lesson.s").toString();
  for (const [word, immediate] of [["00900513", 9], ["00500513", 5], ["fff00513", -1]]) {
    projects.push(build("fence-i", fenceSource.replace("0x00900513", `0x${word}`),
      { word, immediate, fence: true, single: true }));
  }
  projects.push(build("fence-i", fenceSource.replace("    fence.i", "    nop # control for uncached fetch"),
    { word: "00900513", immediate: 9, fence: false, single: true }));
  for (const initial of [0, 42]) {
    const original = sourceInput("reservation-retry", "lesson-failure-diagnostic.s").toString();
    const source = original.replace("counter: .dword 0", `counter: .dword ${initial}`);
    projects.push(build("reservation-invalidation", source, { initial }));
  }

} finally {
  rmSync(folder, { recursive: true, force: true });
}

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  const context = await browser.newContext({ offline: true });
  const page = await context.newPage();
  const rows = await page.evaluate(async ({ glue, bytes, projects }) => {
    const { default: init, ChapterXHartPair } = await import(glue);
    const wasm = await init({ module_or_path: new Uint8Array(bytes) });
    const expect = (condition, message) => { if (!condition) throw new Error(message); };
    const hex = (value) => `0x${value.toString(16)}`;
    const reg = (state, number) => state[6 + number];
    const rows = [];
    const initialLinearMemoryBytes = wasm.memory.buffer.byteLength;
    const phases = [[0, 1], [1, 1, 1, 0]];

    for (const project of projects) {
      const syms = project.symbols;
      if (project.id === "oversize-elf") {
        const previous = wasm.memory.buffer.byteLength;
        let rejection;
        try {
          const unexpectedlyLoaded = ChapterXHartPair.load(new Uint8Array(project.elf));
          unexpectedlyLoaded.free();
        } catch (error) {
          rejection = String(error);
        }
        expect(rejection === "ELF segment exceeds the flat Chapter X RAM window", "oversized RAM image rejected");
        const allocationDelta = wasm.memory.buffer.byteLength - previous;
        expect(allocationDelta < 1024 * 1024, "oversized ELF rejection did not allocate a RAM image");
        rows.push({ id: project.id, rejection, allocationDelta, sourceSHA256: project.sourceSHA256,
          elfSHA256: project.elfSHA256, linearMemoryBytes: wasm.memory.buffer.byteLength });
        continue;
      }
      const schedules = project.single ? [[0]] :
        ["independence", "ram-boundary", "reservation-spans", "atomic-edges"].includes(project.id) ? [[0, 1]] : phases;
      for (const order of schedules) {
        const machine = ChapterXHartPair.load(new Uint8Array(project.elf));
        try {
          const snapshot = (hart) => machine.snapshot(hart);
          const memory = (label) => machine.read_ram(BigInt(syms[label]));
          const pc = (hart) => Number(snapshot(hart)[0]);
          let steps = 0;
          const step = (hart, invalidates = false) => {
            const unchanged = snapshot(1 - hart);
            expect(machine.step(hart), "step accepted");
            steps++;
            const peer = snapshot(1 - hart);
            expect(peer.every((v, i) => i === 4 && invalidates ? v === 0n && unchanged[i] === 1n
              : unchanged[i] === v), "unexpected peer state change on selected step");
          };
          const until = (hart, addr) => {
            for (let n = 0; pc(hart) !== addr && n < 100; n++) step(hart);
            expect(pc(hart) === addr, `hart ${hart} did not reach ${addr.toString(16)}`);
          };
          expect(pc(0) === syms._start && pc(1) === syms._start, "both PCs start at linked entry");
          expect(!machine.step(2), "invalid hart accepted");
          if (project.id === "ram-boundary") {
            const end = 0x80400000n;
            const last = 0x803ffff8n;
            expect(machine.read_ram(last) === 0n, "last complete word is initially zero");
            expect(machine.read_ram(end) === undefined && machine.read_ram(last + 1n) === undefined,
              "outside or partially outside debugger reads return no value");
            until(0, syms.inspect_result);
            const observed = snapshot(0);
            const cause = { store: 7n, load: 5n, fetch: 1n }[project.kind];
            const badAddress = project.kind === "fetch" ? end : last + 4n;
            const trappedPC = project.kind === "fetch" ? end : BigInt(syms.bad_access);
            expect(reg(observed, 18) === cause && reg(observed, 19) === trappedPC &&
              reg(observed, 20) === badAddress, "actual access fault with correct mcause, mepc and mtval");
            expect(reg(observed, 31) === 0n, "ELF BSS independently loaded as zero");
            expect(reg(observed, 7) === 0x1122334455667788n &&
              machine.read_ram(last) === 0x1122334455667788n, "last valid word remains intact");
            rows.push({ id: project.id, kind: project.kind, steps, mcause: hex(reg(observed, 18)),
              mepc: hex(reg(observed, 19)), mtval: hex(reg(observed, 20)), bss: hex(reg(observed, 31)),
              lastValidWord: hex(machine.read_ram(last)), resultPC: hex(BigInt(pc(0))) });
          } else if (project.id === "fence-i") {
            const target = BigInt(syms.target);
            const instruction = () => machine.read_ram(target) & 0xffffffffn;
            const events = [];
            const opAt = new Map(project.ops.map(op => [op.pc, op]));
            expect(instruction() === 0x00700513n, "linked target starts with actual ADDI immediate 7");
            while (pc(0) !== syms.inspect_result && steps < 100) {
              const here = pc(0);
              const current = opAt.get(here);
              const before = instruction();
              step(0);
              const after = instruction();
              if (BigInt(here) === target) {
                events.push({ op: "target", pc: hex(BigInt(here)), afterPC: hex(snapshot(0)[0]),
                  actualWord: hex(before), a0: hex(reg(snapshot(0), 10)) });
              } else if (current?.op === "sw") {
                expect(before === 0x00700513n && after === BigInt("0x" + project.word),
                  "actual store changed only the intended instruction word");
                events.push({ op: "patch", pc: hex(BigInt(here)), linkedWord: current.word,
                  before: hex(before), after: hex(after) });
              } else if (current?.op === "fence.i") {
                expect(before === after, "functional FENCE.I preserves bytes");
                events.push({ op: "fence.i", pc: hex(BigInt(here)), afterPC: hex(snapshot(0)[0]),
                  linkedWord: current.word, actualWord: hex(after) });
              }
            }
            const result = snapshot(0);
            const expected = BigInt.asUintN(64, BigInt(project.immediate));
            expect(pc(0) === syms.inspect_result && snapshot(1)[3] === 0n,
              "single-hart local execution reaches linked result");
            expect(reg(result, 8) === 7n && reg(result, 9) === expected, "both actual return values");
            expect(events.map(x => x.op).join(",") === (project.fence ? "target,patch,fence.i,target" :
              "target,patch,target"), "actual instruction sequence");
            expect(events[0].actualWord === "0x700513" && events[0].a0 === "0x7" &&
              events.at(-1).actualWord === hex(BigInt("0x" + project.word)) && events.at(-1).a0 === hex(expected),
              "actual fetch observed modified instruction and result");
            rows.push({ id: project.id, word: project.word, immediate: project.immediate, fence: project.fence,
              loadSegment: project.loadSegment, steps, target: hex(target), linkedResultPC: hex(BigInt(syms.inspect_result)),
              initial: hex(reg(result, 8)), final: hex(reg(result, 9)), events });
          } else if (project.id === "synchronization") {
            const initial = BigInt.asUintN(64, BigInt(project.initial));
            const delta = BigInt(project.increment);
            const opAt = new Map(project.ops.map(op => [op.pc, op]));
            const events = [];
            const successful = [0, 0], failed = [0, 0];
            const held = [null, null]; // Each outstanding LR's actual observed value.
            let owner = null;
            const lockWord = () => memory("lock") & 0xffffffffn;
            const maxSteps = project.missingRelease ? 400 : 5000;
            expect(memory("counter") === initial, "synchronization initial bytes");
            while (pc(0) !== syms.inspect_result && steps < maxSteps) {
              const hart = order[steps % order.length];
              const here = pc(hart);
              const operation = opAt.get(here);
              const op = operation?.op;
              const a = snapshot(hart);
              const prior = memory("counter");
              const lock = project.mode === "lock" ? lockWord() : 0n;
              const peerReservation = snapshot(1 - hart)[4];
              const invalidates = op === "sc.d.rl" && a[4] === 1n && peerReservation === 1n;
              step(hart, invalidates);
              const b = snapshot(hart);
              const next = memory("counter");
              const event = { step: steps, hart, pc: hex(BigInt(here)),
                afterPC: hex(b[0]), word: operation?.word, before: hex(prior), after: hex(next) };
              if (op === "lr.d.aq") {
                expect(held[hart] === null && b[4] === 1n && b[5] === BigInt(syms.counter) &&
                  reg(b, 7) === prior && next === prior, "real fresh LR and reservation");
                held[hart] = reg(b, 7);
                events.push({ ...event, op: "lr", old: hex(held[hart]), reservation: hex(b[5]) });
              } else if (op === "sc.d.rl") {
                expect(held[hart] !== null && reg(a, 28) === BigInt.asUintN(64, held[hart] + delta),
                  "SC consumes an observed preceding LR value");
                const status = reg(b, 29);
                expect(b[4] === 0n, "SC cleared selected reservation");
                if (status === 0n) {
                  expect(a[4] === 1n && prior === held[hart] && next === BigInt.asUintN(64, prior + delta),
                    "successful SC stored expected word");
                  successful[hart]++;
                } else {
                  expect(a[4] === 0n && next === prior, "failed SC preserves peer bytes");
                  failed[hart]++;
                }
                events.push({ ...event, op: "sc", old: hex(held[hart]),
                  candidate: hex(reg(a, 28)), status: hex(status) });
                held[hart] = null;
              } else if (op === "amoadd.d.aqrl") {
                expect(reg(b, 7) === prior && next === BigInt.asUintN(64, prior + delta),
                  "actual AMO old value and committed increment");
                successful[hart]++;
                events.push({ ...event, op: "amo", old: hex(reg(b, 7)) });
              } else if (project.mode === "lock" && op === "amoswap.w.aq") {
                const old = reg(b, 28);
                expect(old === lock && lockWord() === 1n && next === prior, "actual lock exchange and old word");
                if (old === 0n) {
                  expect(owner === null, "no overlapping actual lock ownership");
                  owner = hart;
                } else {
                  expect(owner !== null && owner !== hart, "failed acquisition leaves owner unchanged");
                  failed[hart]++;
                }
                events.push({ ...event, op: "acquire", old: hex(old), lock: hex(lockWord()), owner });
              } else if (project.mode === "lock" && op === "ld" && operation.operands === "t2,0(s1)" &&
                         here < syms.complete) {
                expect(owner === hart && lock === 1n && reg(b, 7) === prior && next === prior,
                  "critical load occurs only during actual ownership");
                events.push({ ...event, op: "critical-load", owner, lock: hex(lock), value: hex(reg(b, 7)) });
              } else if (project.mode === "lock" && op === "sd" && operation.operands === "t2,0(s1)") {
                expect(owner === hart && lock === 1n && next === BigInt.asUintN(64, prior + delta),
                  "critical store occurs only during actual ownership");
                successful[hart]++;
                events.push({ ...event, op: "critical-store", owner, lock: hex(lock), value: hex(reg(a, 7)) });
              } else if (project.mode === "lock" && op === "amoswap.w.rl") {
                expect(owner === hart && lock === 1n && lockWord() === 0n && next === prior,
                  "actual release stores zero");
                events.push({ ...event, op: "release", owner, lock: hex(lockWord()) });
                owner = null;
              } else if (project.mode === "broken" && (op === "ld" || op === "sd") &&
                         operation.operands === "t2,0(s1)" && here < syms.complete) {
                events.push({ ...event, op, value: hex(reg(b, 7)) });
              }
            }
            const reached = pc(0) === syms.inspect_result;
            const targetCount = project.single ? project.count : 2 * project.count;
            const final = memory("counter");
            if (project.missingRelease) {
              expect(!reached && steps === maxSteps && owner !== null && lockWord() === 1n,
                "missing release reached bounded no-result outcome");
              expect(successful[owner] === 1 && successful[1 - owner] === 0 && failed[1 - owner] > 0,
                "one owner completed store while peer kept failing acquisition");
              expect(final === BigInt.asUintN(64, initial + delta) && !events.some(x => x.op === "release"),
                "missing release preserves held lock and single increment");
              expect(memory("done") === 1n << BigInt(32 * owner), "exactly the completed owner's done flag");
            } else {
              const expectedCount = project.mode === "broken" ? 1 : project.mode === "scaffold" ? 0 : targetCount;
              expect(reached && final === BigInt.asUintN(64, initial + BigInt(expectedCount) * delta),
                "actual linked result and expected shared counter");
              if (project.mode === "broken") expect(events.map(e => e.op).join(",") === "ld,ld,sd,sd", "broken repair trace");
              if (["lock", "lrsc", "amo"].includes(project.mode)) {
                expect(successful[0] === project.count && successful[1] === (project.single ? 0 : project.count),
                  "per-hart committed count");
              }
              if (project.mode === "lock") expect(owner === null && lockWord() === 0n, "released final lock");
              if (project.single) expect(reg(snapshot(0), 30) === final && snapshot(1)[3] === 0n,
                "single-hart control and untouched peer");
              else expect(memory("done") === 0x100000001n, "both actual done flags");
              expect(held.every(value => value === null), "every LR paired with an attempted SC");
            }
            rows.push({ id: project.id, role: project.role, mode: project.mode, initial: project.initial,
              count: project.count, increment: project.increment, order, steps, reached,
              outcome: reached ? "linked-result" : "bounded-no-result",
              actualHart0PC: hex(BigInt(pc(0))), linkedResultPC: hex(BigInt(syms.inspect_result)),
              final: hex(final), successful, failed,
              owner, lock: project.single ? null : hex(lockWord()), done: project.single ? null : hex(memory("done")),
              harts: [0, 1].map(hart => ({ pc: hex(snapshot(hart)[0]), hartId: hex(snapshot(hart)[1]),
                ticks: Number(snapshot(hart)[3]) })), events });
          } else if (project.id === "reservation-spans") {
            const kind = project.kind;
            const base = BigInt(syms.counter);
            expect(base % 4096n === 4088n && BigInt(syms.guard) === base + 8n, "cross-page fixture placement");
            const before = memory("counter");
            const beforeGuard = memory("guard");
            until(0, syms.hart0_lr);
            step(0);
            const lr = snapshot(0);
            expect(lr[4] === 1n && lr[5] === base && pc(0) === syms.hart0_sc, "real reservation");
            expect(reg(lr, 7) === (kind === 3 ? 0xffffffff80000000n : before), "actual LR value");
            until(1, syms.peer_write);
            const peerPC = pc(1);
            step(1, kind !== 2);
            const after = memory("counter"), afterGuard = memory("guard");
            const expected = [0xaa22334480000000n, before, before, 0x8081828384858687n, before + 1n];
            const expectedGuard = [0x0102030405060799n, beforeGuard, 0x8081828384858687n, beforeGuard, beforeGuard];
            expect(after === expected[kind] && afterGuard === expectedGuard[kind], "exact committed peer bytes");
            expect(snapshot(0)[4] === (kind === 2 ? 1n : 0n), "overlapping reservation invalidation");
            step(0);
            const sc = snapshot(0), status = reg(sc, 29);
            expect(pc(0) === syms.inspect_result && sc[4] === 0n, "actual SC completion and cleared reservation");
            expect(kind === 2 ? status === 0n : status !== 0n, "actual SC outcome");
            expect(memory("counter") === (kind === 2 ? 0x5566778890000001n : after) &&
              memory("guard") === afterGuard, "SC exact final memory");
            rows.push({ id: project.id, kind, steps, address: hex(base), lrPC: hex(BigInt(syms.hart0_lr)),
              peerPC: hex(BigInt(peerPC)), scPC: hex(BigInt(syms.hart0_sc)), lrValue: hex(reg(lr, 7)),
              before: hex(before), beforeGuard: hex(beforeGuard), after: hex(after), afterGuard: hex(afterGuard),
              scStatus: hex(status), final: hex(memory("counter")), guard: hex(memory("guard")) });
          } else if (project.id === "atomic-edges") {
            const { width, mode } = project;
            const base = BigInt(syms.counter);
            const before = memory("counter"), guard = memory("guard");
            const sentinel = 0xffffffffffffffffn;
            const trap = mode >= 3;
            until(0, trap ? syms.inspect_trap : syms.inspect_result);
            const o = snapshot(0);
            if (trap) {
              const cause = mode === 5 ? 4n : [3, 4, 8].includes(mode) ? 7n : 6n;
              const address = [3, 4, 8].includes(mode) ? 0x80400000n : base + BigInt(width / 2);
              const faultPC = BigInt(mode === 5 ? syms.try_lr : syms.try_atomic);
              expect(reg(o, 20) === cause && reg(o, 21) === faultPC && reg(o, 22) === address,
                "actual atomic trap cause, PC and address");
              expect(reg(o, 29) === sentinel && reg(o, 30) === sentinel && reg(o, 31) === sentinel,
                "trapping atomic preserved destination registers");
              expect(memory("counter") === before && memory("guard") === guard && o[4] === 0n, "atomic trap preserved bytes and SC attempts consumed reservation");
            } else {
              expect(reg(o, 7) === (width === 4 ? 0xffffffff80000000n : before), "LR width and sign extension");
              expect(mode === 0 ? reg(o, 29) === 0n : reg(o, 29) !== 0n, "first SC status");
              expect(reg(o, 30) !== 0n && o[4] === 0n, "second SC fails without fresh LR and consuming reservation");
              const expected = width === 4 ? 0x1122334490000001n : 0x5566778890000001n;
              expect(memory("counter") === (mode === 0 ? expected : before) &&
                memory("guard") === guard, "SC exact width and guard");
            }
            rows.push({ id: project.id, width, mode, steps, trap, pc: hex(o[0]), lrPC: hex(BigInt(syms.try_lr)),
              atomicPC: hex(BigInt(syms.try_atomic)), address: hex(base), before: hex(before), guardBefore: hex(guard),
              cause: trap ? hex(reg(o, 20)) : null, mepc: trap ? hex(reg(o, 21)) : null,
              mtval: trap ? hex(reg(o, 22)) : null, lrValue: hex(reg(o, 7)), status: hex(reg(o, 29)),
              secondStatus: hex(reg(o, 30)), amoRD: hex(reg(o, 31)), final: hex(memory("counter")),
              guard: hex(memory("guard")), reservation: hex(o[4]) });
          } else if (project.id === "independence") {
            const initial = memory("shared");
            expect(initial === 0x1122334455667788n, "initialized shared data");
            until(0, syms.hart0_read);
            until(1, syms.hart1_read);
            const h0 = snapshot(0), h1 = snapshot(1);
            expect(reg(h0, 8) === 0n && reg(h1, 8) === 1n, "actual CSRR mhartid");
            expect(h0[2] === 16n && h1[2] === 17n, "independent actual CSRW mscratch");
            expect(memory("shared") === 99n, "hart 1 wrote actual shared RAM");
            until(0, syms.hart0_done);
            const hart0Read = reg(snapshot(0), 5);
            expect(hart0Read === 99n && memory("shared") === 101n, "hart 0 read and wrote same RAM");
            until(1, syms.hart1_done);
            const hart1Read = reg(snapshot(1), 5);
            expect(hart1Read === 101n, "hart 1 read hart 0 write");
            rows.push({
              id: project.id, steps, initial: hex(initial), hart0Read: hex(hart0Read), hart1Read: hex(hart1Read),
              harts: [0, 1].map((hart) => {
                const s = snapshot(hart);
                return { pc: hex(s[0]), mhartid: hex(reg(s, 8)), mscratch: hex(s[2]), ticks: Number(s[3]) };
              }),
            });
          } else if (project.id === "reservation-invalidation") {
            const initial = BigInt(project.initial);
            const lr = project.ops.find(({ op }) => op === "lr.d.aq");
            const sc = project.ops.find(({ op }) => op === "sc.d.rl");
            const store = project.ops.find(({ op, operands }) => op === "sd" && operands === "t5,0(s1)");
            expect(memory("counter") === initial, "loaded reset counter");
            const observations = [];
            while (pc(0) !== syms.inspect_result && steps < 1000) {
              const hart = order[steps % order.length];
              const here = pc(hart);
              const before = memory("counter");
              const isStore = here === store.pc;
              step(hart, isStore);
              if (here === lr.pc) {
                const s = snapshot(hart);
                expect(hart === 0 && s[4] === 1n && reg(s, 7) === initial, "architectural LR");
                observations.push({ hart, op: lr.op, pc: hex(s[0] - 4n), old: hex(reg(s, 7)), reserved: hex(s[5]) });
              }
              if (isStore) {
                expect(hart === 1 && memory("counter") === 42n && snapshot(0)[4] === 0n, "peer store invalidated reservation");
                observations.push({ hart, op: store.op, pc: hex(BigInt(here)), before: hex(before), after: hex(memory("counter")) });
              }
              if (here === sc.pc) {
                const s = snapshot(hart);
                expect(hart === 0 && reg(s, 29) !== 0n && memory("counter") === before && before === 42n, "failed SC preserved data");
                observations.push({ hart, op: sc.op, pc: hex(BigInt(here)), status: hex(reg(s, 29)), after: hex(memory("counter")) });
              }
            }
            expect(pc(0) === syms.inspect_result && reg(snapshot(0), 30) === 42n, "invalidation linked result");
            expect(observations.map(x => x.op).join(",") === "lr.d.aq,sd,sc.d.rl", "invalidation exact order");
            rows.push({ id: project.id, initial: project.initial, order, steps,
              resultPC: hex(BigInt(pc(0))), final: hex(memory("counter")), observations });
          } else if (project.id === "atomic-add") {
            const initial = BigInt.asUintN(64, BigInt(project.initial));
            const amo = project.ops.find(({ op }) => op === "amoadd.d.aqrl");
            const observations = [];
            expect(memory("counter") === initial, "atomic reset counter");
            while (pc(0) !== syms.inspect_result && steps < 5000) {
              const hart = order[steps % order.length];
              const here = pc(hart);
              if (here === amo.pc) {
                const before = memory("counter");
                step(hart);
                const old = reg(snapshot(hart), 7), after = memory("counter");
                expect(old === before && after === BigInt.asUintN(64, before + 1n), "indivisible AMO read/write");
                observations.push({ hart, pc: hex(BigInt(here)), word: amo.word, old: hex(old), after: hex(after) });
              } else {
                step(hart);
              }
            }
            const final = BigInt.asUintN(64, initial + BigInt(2 * project.count));
            expect(pc(0) === syms.inspect_result && memory("counter") === final, "atomic linked result");
            expect([0, 1].every(hart => observations.filter(x => x.hart === hart).length === project.count), "AMO operation count");
            expect(new Set(observations.map(x => x.old)).size === 2 * project.count, "AMO unique old values");
            rows.push({ id: project.id, initial: project.initial, count: project.count, order, steps,
              resultPC: hex(BigInt(pc(0))), final: hex(final), observations });
          } else {
            const initial = BigInt.asUintN(64, BigInt(project.initial));
            expect(memory("counter") === initial, "initialized counter on reset");
            const load = project.ops.find(({ op, operands }) => op === "ld" && operands === "t2,0(s1)");
            const store = project.ops.find(({ op, operands }) => op === "sd" && operands === "t2,0(s1)");
            const observations = [];
            while (pc(0) !== syms.inspect_result && steps < 1000) {
              const hart = order[steps % order.length];
              const before = pc(hart);
              step(hart);
              if (before === load.pc || before === store.pc) {
                const op = before === load.pc ? load : store;
                observations.push({
                  hart, op: op.op, word: op.word, pc: hex(BigInt(before)),
                  t2: hex(reg(snapshot(hart), 7)), counter: hex(memory("counter")),
                });
              }
            }
            const final = BigInt.asUintN(64, initial + 1n);
            expect(pc(0) === syms.inspect_result && memory("counter") === final, "reached actual linked result");
            expect(observations.map(({ op }) => op).join(",") === "ld,ld,sd,sd", "both actual LD before SD");
            expect(observations[0].t2 === hex(initial) && observations[1].t2 === hex(initial), "same loaded old word");
            expect(reg(snapshot(0), 8) === 0n && reg(snapshot(1), 8) === 1n, "actual independent hart IDs");
            rows.push({ id: project.id, initial: project.initial, order, steps,
              resultPC: hex(BigInt(pc(0))), final: hex(final), observations });
          }
          rows.at(-1).elfSHA256 = project.elfSHA256;
          rows.at(-1).sourceSHA256 = project.sourceSHA256;
          rows.at(-1).linearMemoryBytes = wasm.memory.buffer.byteLength;
        } finally {
          machine.free();
        }
      }
    }
    expect(wasm.memory.buffer.byteLength <= 16 * 1024 * 1024, "bounded profile fits the technical memory budget");
    return { rows, initialLinearMemoryBytes, linearMemoryBytes: wasm.memory.buffer.byteLength };
  }, { glue: "data:text/javascript;base64," + glue.toString("base64"), bytes: [...wasm], projects });
  console.log(JSON.stringify({ chromium: browser.version(), offlineContext: true, authoredHead, linkerSHA256: hash(linker),
    glueSHA256: hash(glue), wasmSHA256: hash(wasm), wasmBytes: wasm.length, ...rows }));
} finally {
  await browser.close();
}
