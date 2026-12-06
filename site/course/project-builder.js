// Copyright © 2026 Christopher Snow
// Explicit multi-object freestanding project build. Every linked object comes
// from one named, visible source file in the submitted immutable snapshot.
import { messagePassingScope } from "./message-passing-scope.js";
import { typedPortScope,linkedPortScope } from "./port-typed-scope.js";
import { typedStorageScope, linkedStorageScope } from "./baremetal-storage-scope.js";
import { typedBootSource } from "./boot-typed-scope.js";
import { typedTimerScope, linkedTimerScope, typedTimerInterruptScope, linkedTimerInterruptScope } from "./timer-typed-scope.js";
import { staticFenceProject, linkedStaticFence } from "./static-fence.js";
import { MAX_SOURCE_BYTES } from "../build.js";
import { compileObject } from "./compiler.js";
import { readElf } from "./elf.js";
import { disassemble, readSegments } from "./builder.js";
import { readRelocatable } from "./object-inspection.js";
import { projectOptions, projectTarget } from "./project-workspace.js";
export { projectAssemblyIdentity } from "./project-workspace.js";

const namePattern = /^[a-zA-Z0-9_-]+\.(?:s|c|ld)$/;
const objectName = (name) => name.replace(/\.[sc]$/, ".o");
export function validateProject(project) {
  const files = project?.files;
  if (!Array.isArray(files) || files.length < 2 || files.length > 8)
    throw new Error("Provide two to eight explicit project source files.");
  const names = new Set(), objects = new Set(), scripts = [];
  for (const file of files) {
    if (typeof file?.name !== "string" || !namePattern.test(file.name) ||
        typeof file.source !== "string" || !file.source.trim())
      throw new Error("Each project file must have a simple .s, .c or .ld name and nonempty source.");
    if (names.has(file.name)) throw new Error("Project source names must be unique.");
    names.add(file.name);
    if (file.name.endsWith(".ld")) scripts.push(file.name);
    else {
      const object = objectName(file.name);
      if (objects.has(object)) throw new Error("Resulting object names must be unique.");
      objects.add(object);
    }
    if (new TextEncoder().encode(file.source).length > MAX_SOURCE_BYTES)
      throw new Error(file.name + ": source exceeds the 64 KiB limit.");
  }
  if (!names.has(project.entry) || !project.entry.endsWith(".s"))
    throw new Error("Select an explicit assembly entry file included in the project.");
  const options = project.buildOptions;
  let buildOptions;
  if (options !== undefined) {
    buildOptions = projectOptions(options, files);
  } else if (scripts.length)
    throw new Error("An explicit project linker script requires explicit build options.");
  // Snapshot strings and typed settings, independent of later editor changes.
  return { entry: project.entry, files: files.map(({ name, source }) => ({ name, source })),
    ...(buildOptions ? { buildOptions } : {}) };
}

// Preparation and the selected execution target must agree. The base
// selects a single-hart engine; a two-hart project may be built/linked
// but cannot silently run on it. Only the qualified one-hart UART
// reference can run this new typed path until independent selection.
export function validateProjectRequest(input, lesson, mode) {
  const snapshot = validateProject(input);
  const target = projectTarget(snapshot.buildOptions);
  if (lesson?.kind !== "program" ||
      ![undefined,"xv6","bare-metal"].includes(lesson.target) ||
      target !== (lesson.target ?? "xv6") ||
      (target === "bare-metal" && lesson.language !== "asm"))
    throw new Error("The project profile must match its complete program execution target.");
  if (!["assemble","link","run"].includes(mode))
    throw new Error("Choose Assemble, Link, or Run for the current explicit project.");
  if (mode === "run" && target === "bare-metal") {
    if(lesson.id==="boot-print"&&lesson.typedBootReference&&!typedBootSource(snapshot,lesson))throw new Error("Run this one-hart UART reference with the supplied source/linker and a supported ordinary message; other edits may be assembled or linked only.");
    const timer=lesson.id==="timer-compare"&&lesson.typedTimerReference===true;
    if(timer&&!typedTimerScope(snapshot))throw new Error("Run this one-hart timer polling reference with the supplied source/linker and DELTA 0, 100, 10000 or 100000. Other edits may be assembled or linked only.");
    const irq=lesson.typedTimerInterruptReference===true&&["trap-save-restore","uart-timer-counter"].includes(lesson.id);
    if(irq){
      const scope=typedTimerInterruptScope(snapshot);
      if(!scope||scope.kind!==(lesson.id==="trap-save-restore"?"trap":"counter"))
        throw new Error("Run this one-hart timer reference with the supplied source/linker and approved ordinary sentinel/count and DELTA inputs. Other edits may be assembled or linked only.");
    }
    const port=lesson.id==="port-statistics"&&lesson.typedPortReference===true;
    if(port&&!typedPortScope(snapshot))throw new Error("This current port is build/export-only. Browser execution requires one of the eleven exact qualified ordinary source/linker pairs.");
    const storage=lesson.typedStorageReference===true&&["startup-storage","linker-placement","mmio-poll"].includes(lesson.id);
    if(storage){
      const scope=typedStorageScope(snapshot),expected={"startup-storage":"startup","linker-placement":"placement","mmio-poll":"uart"}[lesson.id];
      if(!scope||scope.kind!==expected)
        throw new Error("Run this one-hart reference with its supplied complete source/linker and approved ordinary inputs. Other edits may be assembled or linked only.");
    }
    const staticFence=lesson.id==="fence-i-local"&&lesson.staticFenceReference;
    if(staticFence&&!staticFenceProject(snapshot))throw new Error("Run this static one-hart fixture with the supplied linker and the second immediate 9, 5 or -1. Other edits can be assembled or linked only.");
    const single=lesson.id==="reservation-retry"&&lesson.singleReservationReference&&snapshot.entry==="lesson-single-hart.s"&&lesson.projectDrafts?.single?.entry===snapshot.entry;
    if(single&&snapshot.buildOptions.hartCount!==1)throw new Error("This separate complete reservation project requires one hart.");
    if (snapshot.buildOptions.hartCount === 2) {
      if (!lesson.hartPairReference || !["two-harts-shared-word","reservation-retry","atomic-add","lock-acquire-release","shared-counter-repair","rvwmo-message-passing"].includes(lesson.id))
        throw new Error("Two-hart execution is not qualified for this activity; assemble or link only.");
      if(lesson.id==="rvwmo-message-passing"){
        if(!messagePassingScope(snapshot))throw new Error("Run the complete ordered comparison with MESSAGE 42, -7 or 99. Other edits may be assembled or linked only.");
        return snapshot;
      }
      // The separate authored 10.2 diagnostic has no MODE/COUNT loop.
      // It is a distinct complete project available only by explicit local
      // activity opt-in, never a fallback from the normal retry source.
      const diagnostic=lesson.id==="reservation-retry"&&snapshot.entry==="lesson-failure-diagnostic.s"&&
        lesson.projectDrafts?.diagnostic?.entry===snapshot.entry;
      if(diagnostic)return snapshot;
      const source=snapshot.files.find(f=>f.name===snapshot.entry).source;
      const modes=[...source.matchAll(/^\s*\.equ\s+MODE\s*,\s*(\d+)\s*$/gm)];
      const counts=[...source.matchAll(/^\s*\.equ\s+COUNT\s*,\s*(\d+)\s*$/gm)];
      const allowed=lesson.id==="two-harts-shared-word"?[0]:lesson.id==="lock-acquire-release"?[2]:lesson.id==="shared-counter-repair"?[0,1]:[1],
        selectedMode=Number(modes[0]?.[1]),n=Number(counts[0]?.[1]);
      if(modes.length!==1||counts.length!==1||!allowed.includes(selectedMode)||!Number.isSafeInteger(n)||n>1000||(selectedMode===0&&n!==1))
        throw new Error("Choose this activity's specified MODE and bounded COUNT before running.");
    } else if (!timer&&!irq&&!storage&&!port&&!staticFence&&!single&&(lesson.id !== "boot-print" || !lesson.baremetalReference))
      throw new Error("This typed bare-metal activity is not yet qualified for execution; assemble or link only.");
  }
  return snapshot;
}

const textSymbols = (elf, text) => [...elf.symbols.values()]
  .filter(s => s.name && text.some(t => s.value >= t.start && s.value < t.end))
  .map(s => ({ name: s.name, address: s.value, size: s.size }));
const objectMetadata = (name, bytes) => {
  const elf = readElf(bytes);
  return {
    name, bytes: bytes.length, elfClass: elf.elfClass, machine: elf.machine,
    symbols: [...elf.symbols.values()].filter(s => (s.info >> 4) !== 0)
      .map(s => ({ name: s.name, section: s.section, value: s.value, size: s.size })),
  };
};
// Artifact observations are enabled only for projects with explicit build
// options. The already-qualified fixed Chapter V projects keep their existing
// metadata and pinned script default until the shared editor exposes options.
const sha256 = async input => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",
  typeof input === "string" ? new TextEncoder().encode(input) : input)),
  b => b.toString(16).padStart(2, "0")).join("");
const sectionMetadata = s => ({ index: s.index, name: s.name, type: s.type,
  flags: String(s.flags), address: String(s.address), offset: String(s.offset), size: String(s.size),
  alignment: String(s.alignment) });
const relocatableMetadata = async ({name, bytes}) => {
  const object = readRelocatable(bytes);
  const symbolMetadata = s => ({ name: s.name, tableIndex: s.tableIndex, index: s.index,
    binding: s.info >> 4, type: s.info & 15, sectionIndex: s.sectionIndex,
    sectionName: s.sectionName, value: String(s.value), size: String(s.size) });
  return { name, sha256: await sha256(bytes), bytes: bytes.length, type: object.type, machine: object.machine,
    sections: object.sections.map(sectionMetadata), symbols: object.symbols.map(symbolMetadata),
    relocations: object.relocations.map(r => ({ sectionIndex: r.targetSection, section: r.targetSectionName,
      offset: String(r.offset), type: r.type, typeName: r.typeName, symbol: symbolMetadata(r.symbol),
      addend: String(r.addend) })) };
};
const executableMetadata = async (bytes, elf) => {
  const v = elf.view, u64 = offset => v.getBigUint64(offset, true).toString();
  const start = Number(v.getBigUint64(32, true)), size = v.getUint16(54, true), count = v.getUint16(56, true);
  return { sha256: await sha256(bytes), bytes: bytes.length, magic: [...bytes.slice(0, 4)],
    elfClass: bytes[4], encoding: bytes[5], type: v.getUint16(16, true),
    machine: v.getUint16(18, true), entry: u64(24), sections: elf.sections.map(s => {
      const o = Number(v.getBigUint64(40, true)) + s.index * v.getUint16(58, true);
      return { index: s.index, name: s.name, type: s.type, flags: u64(o+8), address: u64(o+16),
        offset: u64(o+24), size: u64(o+32), alignment: u64(o+48) };
    }),
    symbols: [...elf.tables.entries()].flatMap(([tableIndex, entries]) => entries.map(s => {
      const table = elf.sections[tableIndex], o = table.offset + s.index * table.entrySize;
      return { tableIndex, index: s.index, name: s.name, binding: s.info >> 4, type: s.info & 15,
        sectionIndex: s.section, sectionName: elf.sections[s.section]?.name ?? null,
        value: u64(o+8), size: u64(o+16) };
    })),
    segments: Array.from({length: count}, (_, i) => {
      const o = start + i * size;
      return { type: v.getUint32(o, true), flags: v.getUint32(o + 4, true), offset: u64(o + 8),
        vaddr: u64(o + 16), paddr: u64(o + 24), filesz: u64(o + 32), memsz: u64(o + 40), alignment: u64(o + 48) };
    }) };
};

// Keep assembled bytes/commands private and owned by an opaque handle. A
// comparison can link the exact same objects twice without reassembly or a
// mutable caller-provided object set. No global cache survives a new project.
const preparedProjects = new WeakMap();
export async function assembleProject(input, assets, factories) {
  const project = validateProject(input);
  const commands = [], diagnostics = [], objects = [];
  function report(line) {
    if (diagnostics.join("\n").length < 32000) diagnostics.push(String(line));
  }
  const options = { noInitialRun: true, print: report, printErr: report };
  const assemble = async ({ name, source }, output) => {
    const assembler = await factories.as({ ...options, wasmBinary: assets.as });
    assembler.FS.writeFile(name, source);
    const args = ["-march="+(project.buildOptions?.march??"rv64gc"), "-mabi="+(project.buildOptions?.mabi??"lp64d"), project.buildOptions?.assemblerRelax ? "-mrelax" : "-mno-relax", "-g", name, "-o", output];
    commands.push({ tool: "GNU as", args: [...args] });
    try {
      if (assembler.callMain(args)) throw new Error("Assembly failed.");
    } catch (error) {
      throw new Error(diagnostics.join("\n").trim() || String(error));
    }
    return assembler.FS.readFile(output).slice();
  };
  // Preserve visible order in the actual link, with explicit entry first.
  const ordered = [project.files.find(f => f.name === project.entry),
    ...project.files.filter(f => f.name !== project.entry && !f.name.endsWith(".ld"))];
  for (const file of ordered) {
    const output = objectName(file.name);
    let bytes;
    try {
      if (file.name.endsWith(".c")) {
        commands.push({ tool: "TinyCC compile_program", args: ["-c", "-nostdinc", "-fno-common", file.name] });
        const compiled = await compileObject(assets.compiler, file.source, file.name);
        compiled.diagnostics.forEach(report);
        bytes = compiled.bytes;
      } else bytes = await assemble(file, output);
    } catch (error) {
      if (!project.buildOptions) throw error;
      const stage = file.name.endsWith(".c") ? "Compiling" : "Assembling";
      throw new Error(stage + " " + file.name + ": " + String(error.message ?? error));
    }
    objects.push({ name: output, bytes });
  }
  const handle = Object.freeze({});
  const scriptName = project.buildOptions?.linkerScript ?? "user.ld";
  const script = project.buildOptions
    ? project.files.find(file => file.name === scriptName).source
    : typeof assets.script === "string" ? assets.script : new TextDecoder().decode(assets.script);
  preparedProjects.set(handle, {project, ordered, objects, commands, diagnostics, scriptName, script, assets, factories});
  return handle;
}
// Build-only inspection has no executable or runtime PC. Returning a clone
// protects the captured object identities from accidental observer mutation.
export async function inspectAssembledProject(handle) {
  const prepared = preparedProjects.get(handle);
  if (!prepared?.project.buildOptions)
    throw new Error("Assemble a current explicit project before inspecting its objects.");
  const {project, objects, commands, assets} = prepared;
  prepared.inspection ??= Promise.all([
    Promise.all(project.files.map(async file => ({name: file.name, sha256: await sha256(file.source)}))),
    Promise.all(objects.map(relocatableMetadata)),
    Promise.all([["GNU as",assets.as],["GNU ld",assets.ld],["GNU objdump",assets.objdump],["TinyCC",assets.compiler]].filter(([,bytes])=>bytes).map(async ([name,bytes])=>({name,sha256:await sha256(bytes)}))),
  ]);
  const [files, metadata, tools] = await prepared.inspection;
  return structuredClone({files, buildOptions: project.buildOptions, objects: metadata, commands, tools});
}
export async function linkProject(handle, settings = {}) {
  const prepared = preparedProjects.get(handle);
  if (!prepared) throw new Error("Assemble a current project before linking.");
  const {project, ordered, objects, scriptName, script, assets, factories} = prepared;
  if (!settings || typeof settings !== "object" || Array.isArray(settings) ||
      Object.keys(settings).some(key => key !== "linkerRelax") ||
      (settings.linkerRelax !== undefined &&
        (!project.buildOptions || typeof settings.linkerRelax !== "boolean")))
    throw new Error("Select a boolean linker relaxation setting for the explicit assembled project.");
  const linkerRelax = settings.linkerRelax ?? project.buildOptions?.linkerRelax ?? false;
  const bare = projectTarget(project.buildOptions) === "bare-metal";
  if (bare && linkerRelax) throw new Error("The selected bare-metal profile requires linker relaxation off.");
  const commands = prepared.commands.map(c => ({tool: c.tool, args: [...c.args]}));
  const diagnostics = [...prepared.diagnostics];
  function report(line) {
    if (diagnostics.join("\n").length < 32000) diagnostics.push(String(line));
  }
  const options = { noInitialRun: true, print: report, printErr: report };
  const linker = await factories.ld({ ...options, wasmBinary: assets.ld });
  for (const object of objects) linker.FS.writeFile(object.name, object.bytes.slice());
  linker.FS.writeFile(scriptName, script);
  const args = [linkerRelax ? "--relax" : "--no-relax", "--require-defined=_start", "-T", scriptName,
    ...objects.map(o => o.name), "-o", "project.elf"];
  commands.push({ tool: "GNU ld", args: [...args] });
  try {
    if (linker.callMain(args)) throw new Error("Linking failed.");
  } catch (error) {
    const diagnostic = diagnostics.join("\n").trim() || String(error);
    throw new Error(project.buildOptions ? "Linking with " + scriptName + ": " + diagnostic : diagnostic);
  }
  const bytes = linker.FS.readFile("project.elf").slice();
  if (bytes.length > 256 * 1024) throw new Error("The executable exceeds the 256 KiB limit.");
  const elf = readElf(bytes), segments = readSegments(bytes);
  if (bare && (elf.elfClass !== 2 || (elf.view.getUint32(48,true)&6)!==0))
    throw new Error("The linked bare-metal executable must use ELF64 LP64.");
  const text = elf.sections.filter(s => s.flags & 4)
    .map(s => ({ start: s.address, end: s.address + s.size }));
  const entry = elf.symbols.get("_start")?.value;
  if (!text.some(t => entry >= t.start && entry < t.end))
    throw new Error("The linked _start is not in executable text.");
  if (project.buildOptions && elf.entry !== entry)
    throw new Error("The explicit script must select the linked _start as the ELF entry.");
  let park = bare ? elf.symbols.get("park")?.value : undefined;
  const source = ordered[0].source;
  const linked = await disassemble(bytes, source, source, factories.objdump, assets.objdump,
    { id: "project-reference", kind: "program", language: "asm", ...(project.buildOptions?{numberReadings:true}:{}) }, elf);
  // A project can be inspected by actual linked symbol/address. Until a
  // file-aware line-breakpoint design is accepted, never claim a source-line
  // mapping (especially C) or map a secondary file onto the active editor.
  for (const row of [...linked.disassembly, ...linked.allInstructions]) {
    row.sourceLine = null; row.sourceFile = null;
  }
  const staticFence=bare?linkedStaticFence(project,elf,linked):null;
  const timerScope=bare?linkedTimerScope(project,elf,linked):null;
  const timerInterruptScope=bare?linkedTimerInterruptScope(project,elf,linked):null;
  const storageScope=bare?linkedStorageScope(project,elf,linked,segments):null;
  const portScope=bare?linkedPortScope(project,elf,linked,segments):null;
  // Selected static checkpoint is a held boundary, not an executed loop.
  if(staticFence)park=staticFence.result;
  if(storageScope?.held)park=storageScope.result;
  const data = elf.symbols.get("lesson_data")?.value ?? segments.find(s => s.flags & 2)?.address ?? text[0].start;
  // Linked data labels are address evidence only, never object extent or
  // permission to read. Existing generic Debugger watches remain explicit.
  const allSymbols=[...elf.tables.values()].flat().filter(s=>s.name);
  const dataSymbols=allSymbols.filter(s=>{
    const section=elf.sections[s.section];
    return (section?.type===1||project.buildOptions&&section?.type===8)&&(section.flags&3)===3&&s.value>=section.address&&s.value<section.address+section.size&&
      allSymbols.filter(other=>other.name===s.name).length===1;
  }).map(s=>({name:s.name,address:s.value}));
  // The one-hart reservation fixture has a single exact named eight-byte
  // counter. Require an actual aligned linked extent; address labels alone
  // never authorise an additional observation.
  let singleCounter=null;
  if(bare&&project.buildOptions.hartCount===1&&project.entry==="lesson-single-hart.s"){
    const matches=allSymbols.filter(s=>s.name==="counter"),counter=matches[0],section=counter&&elf.sections[counter.section];
    if(matches.length===1&&counter.value%8===0&&section?.type===1&&(section.flags&3)===3&&counter.value>=section.address&&
       (counter.size===8||counter.size===0&&counter.value+8===section.address+section.size)&&
       segments.some(seg=>(seg.flags&2)&&counter.value>=seg.address&&counter.value+8<=seg.address+seg.memorySize))
      singleCounter={address:counter.value,extent:8};
  }
  let artifact = null;
  if (project.buildOptions) {
    const assembled = await inspectAssembledProject(handle);
    artifact = { files: assembled.files, buildOptions: {...assembled.buildOptions, linkerRelax},
      objects: assembled.objects, tools: assembled.tools, elf: {...await executableMetadata(bytes, elf),...(bare?{flags:elf.view.getUint32(48,true)}:{})} };
  }
  return {
    elf: bytes, objectBytes: objects.reduce((n, o) => n + o.bytes.length, 0),
    diagnostics: diagnostics.join("\n").trim(), program: source, lineOffset: 0,
    elfMetadata: { entry: elf.entry, elfClass: elf.elfClass, machine: elf.machine },
    ...(bare ? {park,buildOptions:project.buildOptions,...(staticFence?{staticFence}: {}),...(timerScope?{timerScope}: {}),...(timerInterruptScope?{timerInterruptScope}: {}),...(storageScope?{storageScope}: {}),...(portScope?{portScope}: {})} : {}),
    entry, end: 0, data, hasDataSymbol: elf.symbols.has("lesson_data"),
    symbols: textSymbols(elf, text), text, segments, ...linked,
    project: { ...(bare?{target:"bare-metal",hartCount:project.buildOptions.hartCount}:{}), entry: project.entry, files: project.files.map(f => f.name),
      commands, objects: objects.map(o => objectMetadata(o.name, o.bytes)), linkedBytes: bytes.length, dataSymbols, ...(singleCounter?{singleCounter}:{}), ...(staticFence?{staticFence}:{}),...(timerScope?{timerScope}:{}),...(timerInterruptScope?{timerInterruptScope}:{}),...(storageScope?{storageScope}:{}),...(portScope?{portScope}:{}),
      linkerScript: script,
      ...(artifact ? {artifact,...(objects.reduce((n,o)=>n+o.bytes.length,0)<=2*1024*1024?{artifactObjects:objects.map(o=>({name:o.name,bytes:o.bytes.slice()}))}:{})} : {}) },
  };
}

export async function buildProject(input, assets, factories) {
  return linkProject(await assembleProject(input, assets, factories));
}
