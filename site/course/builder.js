// Copyright © 2026 Christopher Snow
import { buildProgram } from "../build.js";
import { compileObject } from "./compiler.js";
import { makeProgram } from "./model.js";
import { readElf } from "./elf.js";
import { inspectObjectBuild } from "./object-inspection.js";
import { linkedProcess } from "./process-observation.js";
import { linkedEcallWrite } from "./ecall-write-observation.js";
import { linkedElfStack } from "./elf-stack-observation.js";
import { linkedAsciiOutput } from "./ascii-output.js";
import { linkedStatsOutput } from "./array-statistics-observation.js";
import { linkedDataWindows } from "./named-data-window.js";
import { independentProgramId } from "./independent-program.js";
export async function buildLesson(
  fragment,
  lesson,
  fixture,
  assets,
  factories,
  platform = "xv6",
) {
  if (!fragment.trim())
    throw new Error(
      `${lesson.language === "c" ? "lesson.c" : "lesson.s"}:1: Error: Enter some code first.`,
    );
  if (lesson.inspectObject === true && (lesson.kind !== "program" || lesson.language !== "asm" || lesson.target === "bare-metal"))
    throw new Error("Object inspection is qualified only for a complete single-file RV64 assembly program.");
  const program = makeProgram(fragment, lesson, fixture, platform);
  const objects = {};
  let compilerDiagnostics = [];
  if (lesson.language === "c") {
    const compiled = await compileObject(assets.compiler, fragment);
    objects["lesson.o"] = compiled.bytes;
    compilerDiagnostics = compiled.diagnostics;
  }
  const built = await buildProgram(
    program.source,
    { ...assets, objects, debug: true, retainObject: lesson.inspectObject === true },
    factories,
    assets.target === "bare-metal" ? "lesson.s" : "program.s",
  );
  const elf = readElf(built.elf);
  const symbol = (name) => elf.symbols.get(name)?.value;
  const park = lesson.target === "bare-metal" ? symbol("park") : undefined;
  const text = elf.sections
    .filter((s) => s.flags & 4)
    .map((s) => ({ start: s.address, end: s.address + s.size }));
  if (
    lesson.target === "bare-metal" &&
    (park === symbol("_start") ||
      !text.some(({ start, end }) => park >= start && park < end))
  )
    throw new Error("Define park on an instruction after startup, where the hart can wait.");
  const linked = await disassemble(
    built.elf, program.source, fragment, factories.objdump, assets.objdump, lesson, elf,
  );
  let objectInspection, objectInspectionError;
  if(lesson.inspectObject===true){
    try { objectInspection=await inspectObjectBuild(built.object,program.source,linked.disassembly,elf,factories.objdump,assets.objdump); }
    catch(error){objectInspectionError=String(error.message??error);}
  }
  const segments=readSegments(built.elf);
  const asciiOutputBinding=linkedAsciiOutput(lesson,elf,segments);
  const statsOutputBinding=linkedStatsOutput(lesson,elf,segments);
  const elfStackBinding=linkedElfStack(lesson,elf,segments);
  const ecallWriteBinding=linkedEcallWrite(lesson,elf);
  const processBinding=linkedProcess(lesson,elf);
  return {
    ...(asciiOutputBinding?{asciiOutputBinding}:{}),
    ...(statsOutputBinding?{statsOutputBinding}:{}),
    ...(elfStackBinding?{elfStackBinding}:{}),
    ...(ecallWriteBinding?{ecallWriteBinding}:{}),
    ...(processBinding?{processBinding}:{}),
    park,
    ...built,
    diagnostics: [...compilerDiagnostics, built.diagnostics]
      .filter(Boolean)
      .join("\n"),
    program: program.source,
    elfMetadata: { entry: elf.entry, elfClass: elf.elfClass, machine: elf.machine },
    lineOffset: program.lineOffset,
    entry:
      lesson.kind === "program"
        ? symbol("_start")
        : lesson.language === "c"
          ? symbol("lesson")
          : symbol("_lab_lesson_begin"),
    // Complete programs have no supplied register-reporting checkpoint.
    end: lesson.kind === "program" ? 0 : symbol("_lab_lesson_end"),
    data:
      symbol("lesson_data") ??
      readSegments(built.elf).find((s) => s.flags & 2)?.address ??
      text[0]?.start ??
      0,
    hasDataSymbol: symbol("lesson_data") !== undefined,
    // Current linked metadata for the named byte windows used by Chapter IV
    // and its LD/ST reference. It never determines actual execution access.
    ...(lesson.chapterFourMemory||lesson.memoryReference||lesson.performanceTrace?.dataSymbol||lesson.fpReference==="transfer"?{dataSymbols:linkedDataWindows(elf,[
      ...(lesson.memoryReference?["lesson_data"]:[]),
      ...(lesson.performanceTrace?.dataSymbol?[lesson.performanceTrace.dataSymbol]:[]),
      ...(lesson.fpReference==="transfer"?["src_s","guard","src_d","dst_s","guard2","dst_d"]:[]),
      ...(lesson.chapterFourMemory?.regions??[]).map(r=>r.name),
      ...Object.values(lesson.chapterDrafts??{}).flatMap(d=>(d.memoryObservation?.regions??[]).map(r=>r.name)),
    ])}:{}),
    messageAddress: symbol("message"),
    messageLength: symbol("message_length"),
    symbols: [...elf.symbols.values()]
      .filter(
        (s) =>
          s.name &&
          !s.name.startsWith("_lab_") &&
          text.some((t) => s.value >= t.start && s.value < t.end),
      )
      .map((s) => ({ name: s.name, address: s.value, size: s.size })),
    text,
    segments,
    ...linked,
    ...(objectInspection ? { objectInspection } : {}),
    ...(objectInspectionError ? { objectInspectionError } : {}),
  };
}
export function readSegments(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    result = [];
  const start = Number(v.getBigUint64(32, true)),
    size = v.getUint16(54, true),
    count = v.getUint16(56, true);
  for (let i = 0; i < count; i++) {
    const o = start + i * size;
    if (v.getUint32(o, true) !== 1) continue;
    result.push({
      address: Number(v.getBigUint64(o + 16, true)),
      fileSize: Number(v.getBigUint64(o + 32, true)),
      memorySize: Number(v.getBigUint64(o + 40, true)),
      flags: v.getUint32(o + 4, true),
    });
  }
  return result;
}
export async function disassemble(
  bytes,
  source,
  fragment,
  factory,
  binary,
  lesson,
  elf,
) {
  if (!factory || !binary) return { disassembly: [], allInstructions: [] };
  let output = "";
  const m = await factory({
    noInitialRun: true,
    wasmBinary: binary,
    print: (s) => {
      output += s + "\n";
    },
    printErr: (s) => {
      output += s + "\n";
    },
  });
  m.FS.writeFile("program.elf", bytes);
  m.FS.writeFile("program.s", source);
  m.FS.writeFile("lesson.c", fragment);
  const instructionLesson = Boolean(lesson.numberReadings || lesson.inspectObject) || ["source-to-machine", "add-inside-processor", "focus-on-instructions", independentProgramId].includes(lesson.id);
  // Meet the machine teaches ADDI before pseudo-instructions, so show the
  // actual instruction mnemonic. Program structure teaches source with LI;
  // keep its existing alias display but retain the linked bytes for stepping.
  const noAliases = instructionLesson || lesson.id === "meet-the-machine";
  const rawInstructions = noAliases || lesson.id === "program-structure";
  const status = m.callMain([
    "-d",
    ...(rawInstructions ? ["--show-raw-insn"] : ["--no-show-raw-insn"]),
    ...(noAliases ? ["-M", "no-aliases"] : []),
    "--line-numbers",
    "program.elf",
  ]);
  if (status)
    throw new Error(
      "Could not disassemble the executable. " + output.slice(-1000),
    );
  const full = lesson.kind === "program";
  const start = elf.symbols.get(
    full ? "_start" : lesson.language === "c" ? "lesson" : "_lab_lesson_begin",
  );
  const end = full
    ? Math.max(
        ...elf.sections
          .filter((s) => s.flags & 4)
          .map((s) => s.address + s.size),
      )
    : lesson.language === "c"
      ? start.value + start.size
      : elf.symbols.get("_lab_lesson_end").value;
  let sourceLine = null,
    sourceFile = null;
  const result = [],
    allInstructions = [];
  for (const line of output.split("\n")) {
    if (/^[0-9a-f]+\s+<[^>]+>:/i.test(line.trim())) {
      sourceLine = null;
      sourceFile = null;
    }
    const location = line.match(/^(.+\.(?:s|S|c)):(\d+)(?:\s.*)?$/);
    if (location) {
      sourceFile = location[1];
      sourceLine = Number(location[2]);
    }
    const instruction = line.match(/^\s*([0-9a-f]+):\s+(.+)$/);
    if (!instruction) continue;
    const address = parseInt(instruction[1], 16);
    const raw = rawInstructions
      ? instruction[2].match(/^([0-9a-f]{4,})\s+(.+)$/)
      : null;
    const mapped = !instructionLesson || sourceFile?.split("/").at(-1) === "program.s";
    const record = {
      address,
      text: raw ? raw[2] : instruction[2],
      sourceLine: mapped ? sourceLine : null,
      sourceFile: mapped ? sourceFile : null,
    };
    if (raw) {
      const offset = elf.offset(address);
      record.bytes = [...elf.bytes.subarray(offset, offset + raw[1].length / 2)]
        .map((byte) => byte.toString(16).padStart(2, "0")).join(" ");
    }
    allInstructions.push(record);
    if (
      full
        ? elf.sections.some(
            (s) =>
              s.flags & 4 &&
              address >= s.address &&
              address < s.address + s.size,
          )
        : address >= start.value && address < end
    )
      result.push({
        ...record,
        sourceLine: lesson.language === "c" ? null : record.sourceLine,
      });
  }
  return { disassembly: result, allInstructions };
}
