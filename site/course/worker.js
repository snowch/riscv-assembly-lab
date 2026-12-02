// Copyright © 2026 Christopher Snow
// Each job owns a fresh machine; the runner supplies prepared tool modules.
importScripts("../vendor/binutils/riscv64-linux-gnu-as.js");
const createAssembler = Module;
importScripts("../vendor/binutils/riscv64-linux-gnu-ld.js");
const createLinker = Module;
importScripts("../vendor/binutils/riscv64-linux-gnu-objdump.js");
const createObjdump = Module;
let projectOperation = null, projectCapture = null, projectModule = null, projectIdentity = null,
  runtimeContext = null;
const send = (type, data = {}) => postMessage({ type, ...data,
  ...(projectOperation !== null ? {projectOperation} : {}) });
let vm,
  built,
  lesson,
  mode = "idle",
  stage = "boot",
  pending = "",
  token = "",
  outputBytes = 0,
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
  startAtBreakpoint = false;
let decoder = new TextDecoder();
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
function drain() {
  const bytes = [];
  let c;
  while ((c = vm.get_output()) !== 0) bytes.push(c);
  return decoder.decode(new Uint8Array(bytes), { stream: true });
}
function freeMachine() {
  const current = vm;
  vm = null;
  current?.free();
}
function finish(error) {
  if (stopped) return;
  try { freeMachine(); } catch (cleanupError) { error ??= cleanupError; }
  if (!error && projectCapture) {
    // The program has genuinely finished. Only the immutable assembly
    // capture remains; another link/run always creates a fresh machine.
    mode = "project-ready";
    send("done", {retainProjectCapture:true});
    return;
  }
  stopped = true;
  mode = "finished";
  projectCapture = null;
  if (error) send("error", { message: error.message || String(error) });
  else send("done");
}
function consume() {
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
  send("snapshot", {
    state: {
      registers,
      memory: { address: text(address), bytes },
      initial: { sp: initialSp, pc: initialPc },
      ...(lesson.id === "program-structure" && Number.isSafeInteger(built.messageAddress) && Number.isSafeInteger(built.messageLength) && built.messageLength >= 0 ? { message: { address: text(built.messageAddress), length: built.messageLength, bytes: inspection.observedBytes(vm, BigInt(built.messageAddress), Math.min(built.messageLength, 64)) } } : {}),
      ...detail,
    },
    pc: text(vm.read_pc()),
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
    if (built.park !== undefined && vm.read_pc() === BigInt(built.park)) finish();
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
  if (stopped || mode === "paused" || mode === "project-ready" || mode === "building") return;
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
        finish();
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
function configureRun(data) {
  breakpointSelection = data.breakpoints ?? {};
  watches = Array.isArray(data.watches) ? data.watches.slice(0, 8) : [];
  startAtBreakpoint = !!data.startAtBreakpoint;
  lesson.debug = !!data.debug;
}
function publishBuild(data) {
  built.breakpoints = built.allInstructions.map((i) => BigInt(i.address));
  selectedBreakpoints = inspection.resolveBreakpoints(
    built,
    breakpointSelection,
  );
  if (data.requiredResult) {
    // The single-file learner's visible result label must also be unique.
    // The real assembler may accept repeated labels at the same address; its
    // ELF symbol table alone cannot distinguish those direct definitions.
    const resultName = breakpointSelection.symbols?.[0];
    const repeated = !data.project && lesson.kind === "program" && lesson.language === "asm" &&
      inspection.directAssemblyLabelCount(data.source, resultName) > 1;
    if (repeated) throw new Error("No unique linked inspect_result instruction. More than one direct source definition of the result label. Keep one definition, then Run to result again.");
    if (selectedBreakpoints.length !== 1)
      throw new Error("No unique linked inspect_result instruction. Restore or repair the result label, then Run to result again.");
  }
  send("built", {
    ...(projectCapture ? {retainProjectCapture:true} : {}),
    bytes: built.elf.length,
    ...(projectCapture || runtimeContext.bareMetal || lesson.datapathModel || ["source-to-machine", "focus-on-instructions"].includes(lesson.id) ? { elf: built.elf } : {}),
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
}
async function beginBuiltRun(data, context) {
  const {runtime, filesystem, assets, kernel, disk, bareMetal} = context;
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
}
function currentAssemblyIdentity(project) {
  const snapshot = projectModule.validateProject(project);
  if (!snapshot.buildOptions) throw new Error("Explicit project options are required.");
  // The only permitted relink change is the actual linker relaxation choice.
  const {linkerRelax, ...assemblyOptions} = snapshot.buildOptions;
  return JSON.stringify({entry:snapshot.entry,files:snapshot.files,buildOptions:assemblyOptions});
}
function projectMode(data) {
  const requested = data.projectMode ?? "run";
  if (!["assemble","link","run"].includes(requested))
    throw new Error("Choose Assemble, Link, or Run for the current explicit project.");
  return requested;
}
async function completeProjectMode(data) {
  const requested = projectMode(data);
  if (requested === "assemble") {
    const assembly = await projectModule.inspectAssembledProject(projectCapture);
    mode = "project-ready";
    send("project-ready", {stage:"assembled",assembly,retainProjectCapture:true});
    return;
  }
  built = await projectModule.linkProject(projectCapture,{linkerRelax:data.project.buildOptions.linkerRelax});
  // A link-only preview has no runtime breakpoint or PC observations.
  publishBuild(requested === "link" ? {...data,requiredResult:false} : data);
  if (requested === "link") {
    const assembly = await projectModule.inspectAssembledProject(projectCapture);
    mode = "project-ready";
    send("project-ready",{stage:"linked",assembly,retainProjectCapture:true});
    return;
  }
  await beginBuiltRun(data,runtimeContext);
}
function resetForRelink(data) {
  freeMachine();
  built = null;
  stage = "boot";
  pending = token = "";
  outputBytes = stepCount = 0;
  decoder = new TextDecoder();
  initialSp = initialPc = pendingStep = null;
  stopped = false;
  mode = "building";
  configureRun(data);
}
onmessage = async ({ data }) => {
  if (data.action === "project-relink") {
    // No second start can mutate an active session. Relink carries a new
    // operation identity so late observations cannot update the new result.
    if (!Number.isSafeInteger(data.projectOperation) ||
        data.projectOperation <= projectOperation) return;
    projectOperation = data.projectOperation;
    try {
      if (!projectCapture || !["paused","project-ready"].includes(mode) || stopped)
        throw new Error("Assemble a current project before relinking.");
      if (data.lesson?.id !== lesson.id || data.lesson?.kind !== lesson.kind ||
          data.lesson?.target !== lesson.target || projectIdentity !== currentAssemblyIdentity(data.project) ||
          projectMode(data) === "assemble")
        throw new Error("Project files or assembly options changed. Assemble the current source again.");
      resetForRelink(data);
      send("phase",{phase:"building",message:"Relinking captured project objects…"});
      await completeProjectMode(data);
    } catch (error) { finish(error); }
    return;
  }
  if (projectOperation !== null && data.action && data.projectOperation !== projectOperation) return;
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
  if (mode !== "idle" || data.action) return;
  mode = "building";
  projectOperation = data.project?.buildOptions ? data.projectOperation : null;
  try {
    lesson = { ...data.lesson, debug: !!data.debug };
    configureRun(data);
    if (data.projectMode && data.projectMode !== "run" && !data.project?.buildOptions)
      throw new Error("Artifact inspection requires a project with explicit build options.");
    if (data.project?.buildOptions && !Number.isSafeInteger(projectOperation))
      throw new Error("An explicit project needs a current session operation identity.");
    const bareMetal = lesson.target === "bare-metal";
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
        data.project ? (data.projectMode === "assemble" ? "Assembling explicit project objects…" : "Building explicit project objects and linking…") : lesson.language === "c"
          ? "Compiling C, assembling and linking…"
          : "Assembling and linking…",
    });
    const buildAssets = {
      as, ld, objdump, compiler,
      script: bareMetal ? await loadLinkerScript("./bare-metal.ld") : script,
    };
    const buildFactories = {
      as: cached(createAssembler, assets.modules.as),
      ld: cached(createLinker, assets.modules.ld),
      objdump: cached(createObjdump, assets.modules.objdump),
    };
    runtimeContext = {runtime,filesystem,assets,kernel,disk,bareMetal};
    if (data.project) {
      if (bareMetal || lesson.kind !== "program")
        throw new Error("The explicit project reference is a complete freestanding xv6 program.");
      projectModule = await import("./project-builder.js");
      if (data.project.buildOptions) {
        projectIdentity = currentAssemblyIdentity(data.project);
        projectCapture = await projectModule.assembleProject(data.project,buildAssets,buildFactories);
        await completeProjectMode(data);
        return;
      }
      built = await projectModule.buildProject(data.project, buildAssets, buildFactories);
    } else built = await builder.buildLesson(data.source, lesson, data.fixture ?? {}, buildAssets, buildFactories);
    publishBuild(data);
    await beginBuiltRun(data,runtimeContext);
  } catch (error) {
    finish(error);
  }
};
