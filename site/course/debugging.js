// Copyright © 2026 Christopher Snow
import { registerIndex, hex } from "./model.js";

export function linkedInstruction(build, name) {
  const symbol = build?.symbols?.find(candidate => candidate.name === name);
  return symbol && build.disassembly.find(row => row.address === symbol.address);
}

// GNU as can accept two definitions at the same address and collapse them
// into one linked symbol. Count direct, visible definitions of a requested
// single-file result label separately from that actual linked observation.
// This is not a general assembler parser: tool diagnostics and linked
// instruction resolution remain authoritative for all other syntax.
export function directAssemblyLabelCount(source, label) {
  if (typeof label !== "string" || !label) return 0;
  const visible = source.replace(
    /"(?:\\[\s\S]|[^"\\])*"|\/(?:\*[\s\S]*?\*\/)|#[^\r\n]*|'(?:\\.|[^\r\n])'?/g,
    text => text.replace(/[^\r\n]/g, " "),
  );
  let count = 0;
  for (let statement of visible.split(/[;\r\n]/)) {
    let definition;
    while ((definition = statement.match(/^\s*([A-Za-z_.$][\w.$]*|\d+)\s*:/))) {
      if (definition[1] === label) count++;
      statement = statement.slice(definition[0].length);
    }
  }
  return count;
}

export function resolveBreakpoints(built, selection = {}) {
  const allowed = new Set(built.disassembly.map((i) => i.address));
  const addresses = new Set();
  for (const line of selection.lines ?? []) {
    const instruction = built.disassembly.find(
      (i) => i.sourceLine !== null && i.sourceLine - built.lineOffset === line,
    );
    if (instruction) addresses.add(instruction.address);
  }
  for (const name of selection.symbols ?? []) {
    const instruction = linkedInstruction(built, name);
    if (instruction) addresses.add(instruction.address);
  }
  for (const address of selection.addresses ?? []) {
    try {
      const n = Number(BigInt(address));
      if (Number.isSafeInteger(n) && allowed.has(n)) addresses.add(n);
    } catch {}
  }
  return [...addresses].sort((a, b) => a - b).map(BigInt);
}

export function observedBytes(vm, address, count = 64) {
  const bytes = [];
  const cache = new Map();
  for (let offset = 0; offset < count; offset++) {
    const position = BigInt.asUintN(64, address + BigInt(offset));
    const aligned = position & ~7n;
    if (!cache.has(aligned)) {
      const error = new Uint8Array(1);
      const value = vm.load_doubleword(aligned, error);
      cache.set(aligned, error[0] ? null : value);
    }
    const value = cache.get(aligned);
    bytes.push(
      value === null ? null : Number((value >> ((position & 7n) * 8n)) & 255n),
    );
  }
  return bytes;
}

export function inspectionState(vm, built, watches = []) {
  const sp = vm.read_register(2);
  const stack = { address: hex(sp), bytes: observedBytes(vm, sp) };
  const samples = [];
  for (const watch of watches.slice(0, 8)) {
    if (
      !Number.isInteger(watch.offset) ||
      Math.abs(watch.offset) > 4096 ||
      ![1, 2, 4, 8].includes(watch.width)
    )
      continue;
    const index = registerIndex(watch.base);
    if (watch.base !== "lesson_data" && index < 0) continue;
    const base =
      watch.base === "lesson_data"
        ? BigInt(built.data)
        : vm.read_register(index);
    const address = BigInt.asUintN(64, base + BigInt(watch.offset));
    samples.push({
      id: watch.id,
      address: hex(address),
      bytes: observedBytes(vm, address, watch.width),
    });
  }
  return { stack, watches: samples };
}
