// Copyright © 2026 Christopher Snow
// Explicit multi-object freestanding project build. Every linked object comes
// from one named, visible source file in the submitted immutable snapshot.
import { MAX_SOURCE_BYTES } from "../build.js";
import { compileObject } from "./compiler.js";
import { readElf } from "./elf.js";
import { disassemble, readSegments } from "./builder.js";

const namePattern = /^[a-zA-Z0-9_-]+\.[sc]$/;
const objectName = (name) => name.replace(/\.[sc]$/, ".o");
export function validateProject(project) {
  const files = project?.files;
  if (!Array.isArray(files) || files.length < 2 || files.length > 8)
    throw new Error("Provide two to eight explicit project source files.");
  const names = new Set(), objects = new Set();
  for (const file of files) {
    if (typeof file?.name !== "string" || !namePattern.test(file.name) ||
        typeof file.source !== "string" || !file.source.trim())
      throw new Error("Each project file must have a simple .s or .c name and nonempty source.");
    const object = objectName(file.name);
    if (names.has(file.name) || objects.has(object))
      throw new Error("Project source names and resulting object names must be unique.");
    names.add(file.name); objects.add(object);
    if (new TextEncoder().encode(file.source).length > MAX_SOURCE_BYTES)
      throw new Error(file.name + ": source exceeds the 64 KiB limit.");
  }
  if (!names.has(project.entry) || !project.entry.endsWith(".s"))
    throw new Error("Select an explicit assembly entry file included in the project.");
  // Snapshot strings, independent of later editor changes.
  return { entry: project.entry, files: files.map(({ name, source }) => ({ name, source })) };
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
export async function buildProject(input, assets, factories) {
  const project = validateProject(input);
  const commands = [], diagnostics = [], objects = [];
  function report(line) {
    if (diagnostics.join("\n").length < 32000) diagnostics.push(String(line));
  }
  const options = { noInitialRun: true, print: report, printErr: report };
  const assemble = async ({ name, source }, output) => {
    const assembler = await factories.as({ ...options, wasmBinary: assets.as });
    assembler.FS.writeFile(name, source);
    const args = ["-march=rv64gc", "-mabi=lp64d", "-mno-relax", "-g", name, "-o", output];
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
    ...project.files.filter(f => f.name !== project.entry)];
  for (const file of ordered) {
    const output = objectName(file.name);
    let bytes;
    if (file.name.endsWith(".c")) {
      commands.push({ tool: "TinyCC compile_program", args: ["-c", "-nostdinc", "-fno-common", file.name] });
      const compiled = await compileObject(assets.compiler, file.source, file.name);
      compiled.diagnostics.forEach(report);
      bytes = compiled.bytes;
    } else bytes = await assemble(file, output);
    objects.push({ name: output, bytes });
  }
  const linker = await factories.ld({ ...options, wasmBinary: assets.ld });
  for (const object of objects) linker.FS.writeFile(object.name, object.bytes);
  linker.FS.writeFile("user.ld", assets.script);
  const args = ["--no-relax", "--require-defined=_start", "-T", "user.ld",
    ...objects.map(o => o.name), "-o", "project.elf"];
  commands.push({ tool: "GNU ld", args: [...args] });
  try {
    if (linker.callMain(args)) throw new Error("Linking failed.");
  } catch (error) {
    throw new Error(diagnostics.join("\n").trim() || String(error));
  }
  const bytes = linker.FS.readFile("project.elf").slice();
  if (bytes.length > 256 * 1024) throw new Error("The executable exceeds the 256 KiB limit.");
  const elf = readElf(bytes), segments = readSegments(bytes);
  const text = elf.sections.filter(s => s.flags & 4)
    .map(s => ({ start: s.address, end: s.address + s.size }));
  const entry = elf.symbols.get("_start")?.value;
  if (!text.some(t => entry >= t.start && entry < t.end))
    throw new Error("The linked _start is not in executable text.");
  const source = ordered[0].source;
  const linked = await disassemble(bytes, source, source, factories.objdump, assets.objdump,
    { id: "project-reference", kind: "program", language: "asm" }, elf);
  // A project can be inspected by actual linked symbol/address. Until a
  // file-aware line-breakpoint design is accepted, never claim a source-line
  // mapping (especially C) or map a secondary file onto the active editor.
  for (const row of [...linked.disassembly, ...linked.allInstructions]) {
    row.sourceLine = null; row.sourceFile = null;
  }
  const data = elf.symbols.get("lesson_data")?.value ?? segments.find(s => s.flags & 2)?.address ?? text[0].start;
  // Linked data labels are address evidence only, never object extent or
  // permission to read. Existing generic Debugger watches remain explicit.
  const allSymbols=[...elf.tables.values()].flat().filter(s=>s.name);
  const dataSymbols=allSymbols.filter(s=>{
    const section=elf.sections[s.section];
    return section?.type===1&&(section.flags&3)===3&&s.value>=section.address&&s.value<section.address+section.size&&
      allSymbols.filter(other=>other.name===s.name).length===1;
  }).map(s=>({name:s.name,address:s.value}));
  return {
    elf: bytes, objectBytes: objects.reduce((n, o) => n + o.bytes.length, 0),
    diagnostics: diagnostics.join("\n").trim(), program: source, lineOffset: 0,
    elfMetadata: { entry: elf.entry, elfClass: elf.elfClass, machine: elf.machine },
    entry, end: 0, data, hasDataSymbol: elf.symbols.has("lesson_data"),
    symbols: textSymbols(elf, text), text, segments, ...linked,
    project: { entry: project.entry, files: project.files.map(f => f.name),
      commands, objects: objects.map(o => objectMetadata(o.name, o.bytes)), linkedBytes: bytes.length, dataSymbols,
      linkerScript: typeof assets.script==="string"?assets.script:new TextDecoder().decode(assets.script) },
  };
}
