// Copyright © 2026 Christopher Snow
// Each job owns a fresh machine; the runner supplies prepared tool modules.
importScripts("../vendor/binutils/riscv64-linux-gnu-as.js");
const createAssembler = Module;
importScripts("../vendor/binutils/riscv64-linux-gnu-ld.js");
const createLinker = Module;
importScripts("../vendor/binutils/riscv64-linux-gnu-objdump.js");
const createObjdump = Module;
const send = (type, data = {}) => postMessage({ type, ...data });
let vm,
  built,
  lesson,
  mode = "idle",
  stage = "boot",
  pending = "",
  token = "",
  outputBytes = 0,
  uartTextSupported = true,
  activeStarted = 0,
  stopped = false,
  stepCount = 0,
  pauseId = 0,
  initialSp = null,
  initialPc = null,
  inspection,
  breakpointSelection = {},
  selectedBreakpoints = [],
  watches = [],
  pendingStep = null,
  startAtBreakpoint = false,
  fpIdentity = null;
const decoder = new TextDecoder();
const text = (value) =>
  "0x" + BigInt.asUintN(64, BigInt(value)).toString(16).padStart(16, "0");
async function loadLinkerScript(path) {
  const r = await fetch(path);
  if (!r.ok)
    throw new Error(
      `Could not load ${path} (HTTP ${r.status}). Retry Build & Run.`,
    );
  return r.text();
}
function drainBytes() {
  const bytes = [];
  let c;
  while ((c = vm.get_output()) !== 0) bytes.push(c);
  return new Uint8Array(bytes);
}
function drain() {
  return decoder.decode(drainBytes(), { stream: true });
}
const qualifiedUartText = b => b === 10 || b === 13 || (b >= 32 && b <= 126);
function finish(error) {
  if (stopped) return;
  stopped = true;
  mode = "finished";
  if (error) send("error", { message: error.message || String(error) });
  else {
    vm.free();
    send("done");
  }
}
// #108 12.1 explicit project: the pinned UART can still have one byte in
// its holding register when the real code first reaches park. Tick only
// after that actual park boundary, bounded, and forward only emitted bytes.
// This is not a hardware timing guarantee or a guest OS exit.
function finishPark() {
  if (built.buildOptions && lesson.id === "boot-print") {
    const arrivalPC = vm.read_pc();
    // The authored 12.1 park is exactly the visible WFI/self-loop. Do not
    // continue running arbitrary edited code beyond a declared park label.
    const at = address => built.allInstructions.find(i => BigInt(i.address) === address)?.text.trim();
    const jump = at(arrivalPC + 4n)?.match(/^j\s+([0-9a-f]+)(?:\s+<[^>]+>)?$/i);
    if (at(arrivalPC) !== "wfi" || !jump || BigInt("0x" + jump[1]) !== arrivalPC)
      throw new Error("The visible park must wait and loop back to park to finish UART output.");
    const drainCycles = 1000;
    vm.run_cycles(drainCycles);
    consume();
    if (stopped) return;
    const afterPC = vm.read_pc();
    if (afterPC !== arrivalPC && afterPC !== arrivalPC + 4n)
      throw new Error("Execution did not remain in the visible park loop.");
    send("park", { arrivalPC: text(arrivalPC), afterPC: text(afterPC), drainCycles });
  }
  finish();
}
function consume() {
  // The approved 12.1 text path counts the actual nonzero bytes returned
  // by the runtime, not a re-encoding of display text. NUL is the API's
  // empty sentinel; this is deliberately not a general raw-byte recorder.
  if (built.buildOptions && lesson.id === "boot-print") {
    const bytes = drainBytes();
    if (!bytes.length) return;
    outputBytes += bytes.length;
    if (outputBytes > 65536) throw new Error("Stopped at the 64 KiB console output limit.");
    uartTextSupported = uartTextSupported && bytes.every(qualifiedUartText);
    const chunk = Array.from(bytes, b => qualifiedUartText(b) ? String.fromCharCode(b)
      : "\\x" + b.toString(16).padStart(2, "0")).join("");
    send("serial", { text: chunk });
    send("output", { text: chunk, uartObservation: { observedBytes: outputBytes, supported: uartTextSupported } });
    return;
  }
  const chunk = drain();
  if (!chunk) return;
  outputBytes += chunk.length;
  if (outputBytes > 65536)
    throw new Error("Stopped at the 64 KiB console output limit.");
  send("serial", { text: chunk });
  if (built.park !== undefined) {
    send("output", { text: chunk.replaceAll("\r", "") });
    return;
  }
  pending += chunk.replaceAll("\r", "");
  if (stage === "boot" && pending.endsWith("$ ")) {
    pending = "";
    stage = "echo";
    mode = lesson.debug ? "seek" : "fast";
    for (const byte of new TextEncoder().encode(`workbench; echo ${token}\n`))
      vm.put_input(byte);
  }
  if (stage === "echo") {
    const end = pending.indexOf("\n");
    if (end >= 0) {
      pending = pending.slice(end + 1);
      stage = "program";
    }
  }
  if (stage !== "program") return;
  const end = pending.indexOf(token);
  if (end >= 0) {
    send("output", { text: pending.slice(0, end) });
    finish();
    return;
  }
  let keep = 0;
  for (let n = 1; n < token.length && n <= pending.length; n++)
    if (pending.endsWith(token.slice(0, n))) keep = n;
  const safe = pending.length - keep;
  if (safe) {
    send("output", { text: pending.slice(0, safe) });
    pending = pending.slice(safe);
  }
}
// Explicit technical opt-in only; current learner routes do not request it.
// The runtime returns no retained physical values outside actual RV64 User FS.
function currentUserFp(pc) {
  const identity = { ...fpIdentity, pc, pauseId };
  if (mode !== "paused")
    return { ...identity, available: false, reason: "not-current-pause" };
  if (typeof vm.read_user_fp_state !== "function")
    return { ...identity, available: false, reason: "runtime-unsupported" };
  const raw = vm.read_user_fp_state();
  if (raw.length !== 35)
    return { ...identity, available: false, reason: "not-current-user-fp-state" };
  const [fs, fcsr, addressSpace, ...registers] = raw;
  return {
    ...identity,
    available: true,
    source: "architectural-user-fpr",
    fs: Number(fs),
    fcsr: text(fcsr),
    frm: Number((fcsr >> 5n) & 7n),
    fflags: Number(fcsr & 31n),
    addressSpace: text(addressSpace),
    registers: registers.map(text),
  };
}
async function sha256(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), b => b.toString(16).padStart(2, "0")).join("");
}
function snapshot(when, trace = null) {
  const registers = Object.fromEntries(
    lesson.registerNames.map((name, i) => [name, text(vm.read_register(i))]),
  );
  if (initialSp === null) initialSp = registers.sp;
  const detail = inspection.inspectionState(vm, built, watches);
  const address =
    lesson.memory === "stack" ? vm.read_register(2) : BigInt(built.data);
  const bytes =
    lesson.memory === "stack"
      ? detail.stack.bytes
      : inspection.observedBytes(vm, address);
  const complete =
    lesson.kind !== "program" && vm.read_pc() === BigInt(built.end);
  let nextInstruction = null;
  if (!complete) {
    vm.disassemble_next_instruction();
    nextInstruction = drain().trim();
  }
  const pc = text(vm.read_pc());
  send("snapshot", {
    state: {
      registers,
      memory: { address: text(address), bytes },
      initial: { sp: initialSp, pc: initialPc },
      ...(lesson.id === "program-structure" && Number.isSafeInteger(built.messageAddress) && Number.isSafeInteger(built.messageLength) && built.messageLength >= 0 ? { message: { address: text(built.messageAddress), length: built.messageLength, bytes: inspection.observedBytes(vm, BigInt(built.messageAddress), Math.min(built.messageLength, 64)) } } : {}),
      ...detail,
      ...(fpIdentity ? { fpObservation: currentUserFp(pc) } : {}),
    },
    pc,
    pauseId,
    when,
    trace,
    nextInstruction,
    complete,
  });
}
function paused(when, trace = null) {
  mode = "paused";
  pauseId++;
  snapshot(when, trace);
  send("phase", { phase: "paused", message: when });
}
function insideText(pc) {
  return built.text.some((s) => pc >= BigInt(s.start) && pc < BigInt(s.end));
}
function step() {
  if (mode !== "paused" || stopped) return;
  try {
    if (++stepCount > 10000)
      throw new Error("Step limit reached. Stop and start a fresh run.");
    const before = vm.read_pc();
    vm.disassemble_next_instruction();
    const instruction = drain().trim();
    // Capture the service number before executing a real ecall. The return
    // observation must not infer the requested service from post-call registers.
    const syscall = /\becall\b/i.test(instruction) ? text(vm.read_register(17)) : null;
    vm.run_cycles(1);
    // A user ecall enters xv6. Returning to user text or completing exit can
    // take several chunks; neither is an execution fault or a new user step.
    if (
      built.park === undefined &&
      !insideText(vm.read_pc()) &&
      /\becall\b/i.test(instruction)
    ) {
      pendingStep = { before, instruction, syscall };
      mode = "step-system-call";
      activeStarted = performance.now();
      send("phase", { phase: "running", message: "Executing system call…" });
      schedule();
      return;
    }
    if (built.park === undefined && !insideText(vm.read_pc()))
      vm.run_until_breakpoints(new BigUint64Array(built.breakpoints), 1000000);
    consume();
    if (stopped) return;
    if (built.park !== undefined && vm.read_pc() === BigInt(built.park)) finishPark();
    else observeStep(before, instruction, syscall);
  } catch (error) {
    finish(error);
  }
}
function observeStep(before, instruction, syscall = null) {
  const after = vm.read_pc();
  if (!insideText(after))
    throw new Error(
      built.park === undefined
        ? "Execution left the user program before reaching another instruction. Inspect the serial log."
        : "Execution left the program’s code. Check the startup, addresses and jumps.",
    );
  const trace = { from: text(before), to: text(after), instruction, ...(syscall !== null ? { syscall } : {}) };
  if (lesson.kind !== "program" && after === BigInt(built.end)) {
    snapshot("After the last lesson instruction", trace);
    mode = "fast";
    activeStarted = performance.now();
    schedule();
  } else paused("After one machine instruction", trace);
}
let scheduled = false;
function schedule() {
  if (scheduled || stopped) return;
  scheduled = true;
  setTimeout(() => {
    scheduled = false;
    tick();
  }, 0);
}
function tick() {
  if (stopped || mode === "paused") return;
  try {
    if (performance.now() - activeStarted > 30000)
      throw new Error(
        "Stopped after 30 seconds of active execution. Check the loop or use Stop.",
      );
    if (mode === "step-system-call") {
      const found = vm.run_until_breakpoints(
        new BigUint64Array(built.breakpoints),
        100000,
      );
      consume();
      if (stopped) return;
      if (found) {
        const { before, instruction, syscall } = pendingStep;
        pendingStep = null;
        observeStep(before, instruction, syscall);
        if (mode === "paused") return;
      }
    } else if (mode === "seek") {
      const found = vm.run_until_breakpoints(
        new BigUint64Array([BigInt(built.entry)]),
        100000,
      );
      consume();
      if (stopped) return;
      if (found) {
        if (lesson.kind !== "program" && built.entry === built.end) {
          snapshot("No lesson instructions; at the reporting checkpoint");
          mode = "fast";
        } else {
          initialSp = text(vm.read_register(2));
          initialPc = text(vm.read_pc());
          if (
            startAtBreakpoint &&
            selectedBreakpoints.length &&
            !selectedBreakpoints.includes(vm.read_pc())
          ) {
            mode = "continue";
          } else {
            paused(
              startAtBreakpoint && selectedBreakpoints.includes(vm.read_pc())
                ? "Breakpoint reached, before this instruction"
                : lesson.kind === "program"
                  ? "Before the program entry instruction"
                  : "Before the first lesson instruction",
            );
            return;
          }
        }
      }
    } else if (built.park !== undefined) {
      const park = BigInt(built.park);
      const breakpoints = mode === "continue" ? selectedBreakpoints : [];
      const found = vm.run_until_breakpoints(
        new BigUint64Array([park, ...breakpoints]),
        100000,
      );
      consume();
      if (!insideText(vm.read_pc()))
        throw new Error(
          "Execution left the program’s code. Check the startup, addresses and jumps.",
        );
      if (vm.read_pc() === park) {
        finishPark();
        return;
      }
      if (found) {
        paused("Breakpoint reached, before this instruction");
        return;
      }
    } else if (mode === "continue") {
      const found = vm.run_until_breakpoints(
        new BigUint64Array(
          lesson.kind === "program"
            ? selectedBreakpoints
            : [...selectedBreakpoints, BigInt(built.end)],
        ),
        100000,
      );
      consume();
      if (stopped) return;
      if (found) {
        if (lesson.kind !== "program" && vm.read_pc() === BigInt(built.end)) {
          snapshot("After the last lesson instruction");
          mode = "fast";
        } else {
          paused("Breakpoint reached, before this instruction");
          return;
        }
      }
    } else {
      vm.run_cycles(100000);
      consume();
    }
    schedule();
  } catch (error) {
    finish(new Error("CPU stopped. " + (error.message || String(error))));
  }
}
onmessage = async ({ data }) => {
  if (data.action === "breakpoints") {
    breakpointSelection = data.selection ?? {};
    if (built && inspection)
      selectedBreakpoints = inspection.resolveBreakpoints(
        built,
        breakpointSelection,
      );
    return;
  }
  if (data.action === "watches") {
    watches = Array.isArray(data.watches) ? data.watches.slice(0, 8) : [];
    return;
  }
  if (data.action === "inspect") {
    if (mode === "paused" && !stopped) {
      try {
        snapshot("Observed at the current pause");
      } catch (error) {
        finish(error);
      }
    }
    return;
  }
  if (data.action === "step") {
    step();
    return;
  }
  if (data.action === "continue") {
    if (mode === "paused") {
      mode = "continue";
      activeStarted = performance.now();
      send("phase", {
        phase: "running",
        message: "Running to the end of your code…",
      });
      schedule();
    }
    return;
  }
  try {
    lesson = { ...data.lesson, debug: !!data.debug };
    breakpointSelection = data.breakpoints ?? {};
    watches = Array.isArray(data.watches) ? data.watches.slice(0, 8) : [];
    startAtBreakpoint = !!data.startAtBreakpoint;
    const bareMetal = lesson.target === "bare-metal";
    // A separate visible-linker field is the opt-in for the approved complete
    // Chapter XII project. Existing legacy target requests remain unchanged.
    const explicitBareMetal = Object.hasOwn(data, "linkerSource");
    if (explicitBareMetal && (!bareMetal || lesson.kind !== "program" || lesson.language !== "asm"))
      throw new Error("An explicit lab.ld requires a complete bare-metal assembly project.");
    send("phase", {
      phase: "loading",
      message: bareMetal ? "Loading the RISC-V tools…" : "Loading tools and xv6…",
    });
    const assets = data.prepared;
    if (!assets?.as) throw new Error("Prepared runner files are missing.");
    try {
      const opening = indexedDB.open("riscv-assembly-tool-modules-v1", 1);
      const db = await new Promise((yes, no) => {
        opening.onsuccess = () => yes(opening.result);
        opening.onerror = () => no(opening.error);
      });
      try {
        const saved = await new Promise((yes, no) => {
          const request = db
            .transaction("modules")
            .objectStore("modules")
            .get(assets.cacheKey);
          request.onsuccess = () => yes(request.result);
          request.onerror = () => no(request.error);
        });
        if (saved?.modules) assets.modules = saved.modules;
      } finally {
        db.close();
      }
    } catch {}
    if (!assets.modules)
      assets.modules = Object.fromEntries(
        await Promise.all(
          ["as", "ld", "objdump", "compiler", "runtime"].map(async (name) => [
            name,
            await WebAssembly.compile(assets[name]),
          ]),
        ),
      );

    const { as, ld, objdump, compiler, script, kernel, disk } = assets;
    const [runtime, builder, filesystem, model, debugging] = await Promise.all([
      import("../vendor/runtime/riscv_emu_rust_wasm.js"),
      import("./builder.js"),
      import("../filesystem.js"),
      import("./model.js"),
      import("./debugging.js"),
    ]);
    function cached(factory, module) {
      return (options) =>
        factory({
          ...options,
          instantiateWasm(imports, receive) {
            const instance = new WebAssembly.Instance(module, imports);
            receive(instance, module);
            return instance.exports;
          },
        });
    }
    lesson.registerNames = model.REGISTERS;
    inspection = debugging;
    send("phase", {
      phase: "building",
      message:
        data.project ? "Building explicit project objects and linking…" : lesson.language === "c"
          ? "Compiling C, assembling and linking…"
          : "Assembling and linking…",
    });
    const linkerScript = explicitBareMetal ? data.linkerSource :
      bareMetal ? await loadLinkerScript("./bare-metal.ld") : script;
    const buildAssets = {
      as, ld, objdump, compiler,
      script: linkerScript,
      ...(explicitBareMetal ? { target: "bare-metal" } : {}),
    };
    const buildFactories = {
      as: cached(createAssembler, assets.modules.as),
      ld: cached(createLinker, assets.modules.ld),
      objdump: cached(createObjdump, assets.modules.objdump),
    };
    if (data.project) {
      if (bareMetal || lesson.kind !== "program")
        throw new Error("The explicit project reference is a complete freestanding xv6 program.");
      const { buildProject } = await import("./project-builder.js");
      built = await buildProject(data.project, buildAssets, buildFactories);
    } else built = await builder.buildLesson(data.source, lesson, data.fixture ?? {}, buildAssets, buildFactories);
    built.breakpoints = built.allInstructions.map((i) => BigInt(i.address));
    selectedBreakpoints = inspection.resolveBreakpoints(
      built,
      breakpointSelection,
    );
    if(data.requiredResult && selectedBreakpoints.length!==1)throw new Error("No unique linked inspect_result instruction. Restore or repair the result label, then Run to result again.");
    // A build/run identity is allocated only for this explicit technical opt-in.
    // Do not retain an observation across workers, rebuilds, or failed builds.
    fpIdentity = data.observeUserFp === true && data.debug === true && lesson.kind === "program" && !bareMetal
      ? { runId: crypto.randomUUID(), elfSHA256: await sha256(built.elf), programSHA256: await sha256(new TextEncoder().encode(built.program)) }
      : null;
    send("built", {
      ...(fpIdentity ? { fpIdentity } : {}),
      ...(explicitBareMetal ? { project: {
        target: "bare-metal",
        files: { "lesson.s": built.program, "lab.ld": linkerScript },
        buildOptions: built.buildOptions,
      } } : {}),
      bytes: built.elf.length,
      ...(bareMetal || lesson.datapathModel || ["source-to-machine", "focus-on-instructions"].includes(lesson.id) ? { elf: built.elf } : {}),
      objectBytes: built.objectBytes,
      ...(built.project ? { project: built.project } : {}),
      ...(lesson.inspectObject ? {objectInspection:built.objectInspection,objectInspectionError:built.objectInspectionError,elf:built.elf} : {}),
      elfMetadata: built.elfMetadata,
      diagnostics: built.diagnostics,
      program: built.program,
      disassembly: built.disassembly,
      segments: built.segments,
      entry: built.entry,
      lineOffset: built.lineOffset,
      messageAddress: built.messageAddress,
      messageLength: built.messageLength,
      allInstructions: built.allInstructions,
      symbols: built.symbols,
      end: built.end,
      data: built.data,
      hasDataSymbol: built.hasDataSymbol,
      ...(built.dataSymbols?{dataSymbols:built.dataSymbols}:{}),
    });
    await runtime.default({
      module_or_path: assets.modules.runtime,
    });
    activeStarted = performance.now();
    if (bareMetal) {
      vm = runtime.WasmRiscv.new();
      vm.setup_program(built.elf);
      if (
        lesson.debug &&
        (!startAtBreakpoint ||
          !selectedBreakpoints.length ||
          selectedBreakpoints.includes(vm.read_pc()))
      ) {
        paused("Before the first startup instruction");
        return;
      }
      mode = lesson.debug ? "continue" : "fast";
      send("phase", { phase: "running", message: "Booting the bare-metal ELF…" });
    } else {
      const { createXv6 } = await import("../xv6-checkpoint.mjs");
      const machine = await createXv6(runtime, {
        kernel, disk, runtimeBytes: assets.runtime, checkpoint: assets.checkpoint,
        runDisk: filesystem.replaceGuestFile(disk, "workbench", built.elf),
      });
      vm = machine.vm;
      token = "__COURSE_" + crypto.randomUUID().replaceAll("-", "") + "__";
      mode = "boot";
      send("phase", { phase: "running", message: machine.restored ? "Restoring xv6 checkpoint…" : "Starting xv6…" });
    }
    schedule();
  } catch (error) {
    finish(error);
  }
};
