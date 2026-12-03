// Copyright © 2026 Christopher Snow
// Technical 3.5 qualification: ELF64 little-endian RISC-V relocatable objects.
// Read the actual captured assembler object, not an object inferred from source.
const relocationNames = new Map([
  [0, "R_RISCV_NONE"], [1, "R_RISCV_32"], [2, "R_RISCV_64"],
  [16, "R_RISCV_BRANCH"], [17, "R_RISCV_JAL"], [18, "R_RISCV_CALL"],
  [19, "R_RISCV_CALL_PLT"], [23, "R_RISCV_PCREL_HI20"],
  [24, "R_RISCV_PCREL_LO12_I"], [25, "R_RISCV_PCREL_LO12_S"],
  [26, "R_RISCV_HI20"], [27, "R_RISCV_LO12_I"], [28, "R_RISCV_LO12_S"],
  [33, "R_RISCV_ADD8"], [34, "R_RISCV_ADD16"], [35, "R_RISCV_ADD32"],
  [36, "R_RISCV_ADD64"], [37, "R_RISCV_SUB8"], [38, "R_RISCV_SUB16"],
  [39, "R_RISCV_SUB32"], [40, "R_RISCV_SUB64"], [51, "R_RISCV_RELAX"],
]);
const malformed = detail => new Error(`Invalid or unsupported ELF64 relocatable object: ${detail}`);
const toOffset = (n, label) => {
  if (n < 0n || n > BigInt(Number.MAX_SAFE_INTEGER)) throw malformed(label);
  return Number(n);
};
export function readRelocatable(input) {
  const bytes = new Uint8Array(input), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const range = (start, size, label) => {
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(size) || start < 0 || size < 0 ||
        start > bytes.length || size > bytes.length - start) throw malformed(label);
  };
  range(0, 64, "header is truncated");
  if (bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46 ||
      bytes[4] !== 2 || bytes[5] !== 1 || bytes[6] !== 1 || view.getUint16(16, true) !== 1 ||
      view.getUint16(18, true) !== 243 || view.getUint32(20, true) !== 1 || view.getUint16(52,true) !== 64)
    throw malformed("expected RISC-V ELF64 ET_REL, little endian");
  const u64 = offset => view.getBigUint64(offset, true);
  const shoff = toOffset(u64(40), "section table offset"), shentsize = view.getUint16(58, true),
    shnum = view.getUint16(60, true), shstrndx = view.getUint16(62, true);
  if (shentsize !== 64 || !shnum || shstrndx >= shnum) throw malformed("section header table");
  range(shoff, shentsize * shnum, "section header table outside file");
  const sections = Array.from({ length: shnum }, (_, index) => {
    const start = shoff + index * shentsize;
    const s = { index, nameOffset: view.getUint32(start, true), type: view.getUint32(start + 4, true),
      flags: u64(start + 8), address: u64(start + 16), offset: toOffset(u64(start + 24), "section offset"),
      size: toOffset(u64(start + 32), "section size"), link: view.getUint32(start + 40, true),
      info: view.getUint32(start + 44, true), alignment: u64(start + 48),
      entrySize: toOffset(u64(start + 56), "section entry size") };
    // NOBITS occupies no backing file bytes. Section zero has no payload.
    if (s.type !== 8 && s.type !== 0) range(s.offset, s.size, "section payload outside file");
    return s;
  });
  const string = (tableIndex, offset) => {
    const table = sections[tableIndex];
    if (!table || table.type !== 3 || offset >= table.size) throw malformed("string table index/offset");
    const start = table.offset + offset, limit = table.offset + table.size;
    let end = start;
    while (end < limit && bytes[end] !== 0) end++;
    if (end === limit) throw malformed("unterminated string table entry");
    return new TextDecoder().decode(bytes.subarray(start, end));
  };
  for (const s of sections) s.name = string(shstrndx, s.nameOffset);
  const tables = new Map();
  for (const s of sections.filter(s => s.type === 2)) {
    if (s.entrySize !== 24 || s.size % 24) throw malformed("symbol table entry size");
    const entries = [];
    for (let o = s.offset; o < s.offset + s.size; o += 24) {
      const sectionIndex = view.getUint16(o + 6, true);
      // Reserved section indices are valid raw symbols, but not normal section mappings.
      if (sectionIndex >= sections.length && sectionIndex < 0xff00) throw malformed("symbol section index");
      if (sectionIndex === 0xffff) throw malformed("extended symbol section index not qualified");
      entries.push({ tableIndex: s.index, index: entries.length, name: string(s.link, view.getUint32(o, true)),
        info: bytes[o + 4], other: bytes[o + 5], sectionIndex, sectionName: sections[sectionIndex]?.name ?? null,
        value: u64(o + 8), size: u64(o + 16) });
    }
    tables.set(s.index, entries);
  }
  const relocations = [];
  if (sections.some(s => s.type === 9)) throw malformed("SHT_REL is not qualified; expected explicit-addend RELA");
  for (const s of sections.filter(s => s.type === 4)) {
    const target = sections[s.info], symbols = tables.get(s.link);
    if (s.entrySize !== 24 || s.size % 24 || !target || !symbols) throw malformed("RELA table references or entry size");
    for (let o = s.offset; o < s.offset + s.size; o += 24) {
      const offset = toOffset(u64(o), "relocation offset"), info = u64(o + 8),
        symbolIndex = Number(info >> 32n), type = Number(info & 0xffffffffn), symbol = symbols[symbolIndex];
      if (!symbol || offset >= target.size) throw malformed("relocation symbol/offset outside target section");
      relocations.push({ relocationSection: s.index, relocationSectionName: s.name,
        targetSection: target.index, targetSectionName: target.name, offset, type,
        typeName: relocationNames.get(type) ?? null, symbolIndex, symbol,
        addend: view.getBigInt64(o + 16, true) });
    }
  }
  return { type: "ET_REL", machine: 243, sections, symbols: [...tables.values()].flat(), relocations,
    sectionBytes(sectionIndex, offset, size) {
      const section = sections[sectionIndex];
      if (!section || section.type === 8 || section.type === 0 || !Number.isSafeInteger(offset) ||
          !Number.isSafeInteger(size) || offset < 0 || size < 0 || offset > section.size || size > section.size - offset)
        throw malformed("requested bytes outside file-backed section");
      return bytes.slice(section.offset + offset, section.offset + offset + size);
    } };
}

// Pinned GNU objdump resolves the actual DWARF line records in the object.
// Read each displayed word from the object bytes and verify it equals objdump's
// word. Relocation rows in textual output are deliberately not parsed as code.
export async function disassembleRelocatable(object, source, factory, binary, parsed = readRelocatable(object)) {
  if (!factory || !binary) throw new Error("Object source mapping requires the pinned GNU objdump.");
  let output = "";
  const report = line => { output += line + "\n"; };
  const tool = await factory({ noInitialRun: true, wasmBinary: binary, print: report, printErr: report });
  tool.FS.writeFile("program.o", object);
  tool.FS.writeFile("program.s", source);
  const status = tool.callMain(["-dr", "--show-raw-insn", "-M", "no-aliases", "--line-numbers", "program.o"]);
  if (status) throw new Error("Could not disassemble the captured object. " + output.slice(-1000));
  let section = null, sourceLine = null, sourceFile = null;
  const instructions = [];
  for (const line of output.split("\n")) {
    const heading = line.match(/^Disassembly of section (.+):$/);
    if (heading) {
      const matches = parsed.sections.filter(s => s.name === heading[1] && (s.flags & 4n));
      if (matches.length !== 1) throw new Error("Object executable section mapping is ambiguous.");
      section = matches[0]; sourceLine = sourceFile = null; continue;
    }
    if (/^[0-9a-f]+\s+<[^>]+>:/i.test(line.trim())) { sourceLine = sourceFile = null; continue; }
    const location = line.match(/^(.+\.s):(\d+)(?:\s.*)?$/);
    if (location) { sourceFile = location[1]; sourceLine = Number(location[2]); continue; }
    const row = line.match(/^\s*([0-9a-f]+):\s+([0-9a-f]{4,})\s+(.+)$/i);
    if (!section || !row) continue;
    const offset = toOffset(BigInt("0x" + row[1]), "object instruction offset"), size = row[2].length / 2;
    if (!Number.isInteger(size)) throw malformed("objdump word length");
    const bytes = parsed.sectionBytes(section.index, offset, size);
    const word = bytes.reduce((w, b, index) => w | (BigInt(b) << BigInt(8 * index)), 0n);
    if (word !== BigInt("0x" + row[2])) throw new Error("Captured object bytes disagree with GNU disassembly.");
    const mapped = sourceFile?.split("/").at(-1) === "program.s";
    instructions.push({ sectionIndex: section.index, section: section.name, offset, size, word,
      bytes: [...bytes].map(b => b.toString(16).padStart(2, "0")).join(" "), text: row[3],
      sourceLine: mapped ? sourceLine : null, sourceFile: mapped ? sourceFile : null,
      relocations: parsed.relocations.filter(r => r.targetSection === section.index && r.offset === offset) });
  }
  return { instructions, output };
}

// The 3.5 qualification supports one executable .text input section, without
// relaxation or compressed instructions. Compare actual line mapping, actual
// section-relative offsets and linked addresses; never synthesize a mapping.
export function correlateObjectInstructions(object, linked, elf) {
  const fail = reason => ({ applicable: false, reason, rows: [] });
  const sections = object.sections.filter(s => s.flags & 4n && s.size);
  if (sections.length !== 1 || sections[0].name !== ".text") return fail("Expected one nonempty executable object .text section.");
  const section = sections[0], targets = elf.sections.filter(s => s.name === ".text" && (s.flags & 4));
  if (targets.length !== 1 || section.size !== targets[0].size) return fail("Object and linked text sections differ in size or are ambiguous.");
  if (object.relocations.some(r => r.targetSection === section.index && r.type === 51)) return fail("Relaxation records are not qualified by this reference.");
  const rows = object.instructions;
  if (rows.length !== linked.length || rows.length * 4 !== section.size) return fail("Object and linked instruction counts differ or are not all four-byte instructions.");
  const byAddress = new Map();
  for (const row of linked) {
    if (byAddress.has(row.address)) return fail("Duplicate linked instruction address.");
    byAddress.set(row.address, row);
  }
  const correspondence = [];
  for (const [index, row] of rows.entries()) {
    const address = targets[0].address + row.offset, linkedRow = byAddress.get(address);
    if (row.size !== 4 || row.offset !== index * 4 || row.sourceLine === null || !linkedRow ||
        linkedRow.sourceLine !== row.sourceLine || linkedRow.bytes?.split(" ").length !== 4 ||
        linkedRow.sourceFile?.split("/").at(-1) !== row.sourceFile?.split("/").at(-1))
      return fail("Actual object and linked source/instruction mapping disagree.");
    const word = linkedRow.bytes.split(" ").reduce((w,b,i) => w | (BigInt("0x" + b) << BigInt(8*i)), 0n);
    correspondence.push({ sourceLine: row.sourceLine, object: row, linked: { ...linkedRow, word } });
  }
  return { applicable: true, reason: null, rows: correspondence };
}

export async function inspectObjectBuild(objectBytes, source, linked, elf, factory, binary) {
  const parsed = readRelocatable(objectBytes);
  const disassembled = await disassembleRelocatable(objectBytes, source, factory, binary, parsed);
  const object = { type: parsed.type, machine: parsed.machine, sections: parsed.sections,
    symbols: parsed.symbols, relocations: parsed.relocations, instructions: disassembled.instructions };
  const linkedSymbols = [...elf.tables.entries()].flatMap(([tableIndex, entries]) => entries.map(s => {
    // Keep exact ELF64 values for this optional evidence, including absolute
    // symbols; the older debugger's small linked addresses stay unchanged.
    const table = elf.sections[tableIndex], offset = table.offset + s.index * table.entrySize;
    return { tableIndex, index: s.index, name: s.name, sectionIndex: s.section,
      sectionName: elf.sections[s.section]?.name ?? null, address: elf.view.getBigUint64(offset + 8, true),
      size: elf.view.getBigUint64(offset + 16, true) };
  }));
  return { ...object, linkedSymbols, correspondence: correlateObjectInstructions(object, linked, elf) };
}
