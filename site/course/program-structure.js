// Copyright © 2026 Christopher Snow
export function callLines(source) {
  return source.split("\n").flatMap((line, index) =>
    /^\s*ecall\s*(?:#.*)?$/.test(line) ? [index + 1] : [],
  ).slice(0, 2);
}

export function programRegions(source) {
  const lines = source.split("\n");
  const data = lines.findIndex(line => /^\s*\.section\s+\.rodata\b/.test(line));
  const entry = lines.findIndex(line => /^\s*\.text\b/.test(line));
  const exit = lines.findIndex(line => /^\s*#\s*exit\(0\)/.test(line));
  if (data < 0 || entry <= data || exit <= entry) return [];
  return [
    {name: "data", label: "Message data", start: 1, end: entry},
    {name: "entry", label: "Entry and write", start: entry + 1, end: exit},
    {name: "exit", label: "Exit", start: exit + 1, end: lines.length},
  ];
}

const $ = id => document.getElementById(id);
const address = n => n == null ? "—" : "0x" + BigInt(n).toString(16);
const decimal = n => n == null ? "—" : BigInt.asIntN(64, BigInt(n)).toString();
const set = (id, value) => { $(id).textContent = value; };

export function renderProgramStructure(view) {
  const panel = $("program-state");
  panel.hidden = $("program-boundary").hidden = view.context.id !== "program-structure";
  if (panel.hidden) return;
  const regions = programRegions(view.source);
  $("program-regions").replaceChildren(...regions.map(region => {
    const li = document.createElement("li");
    li.className = "program-region-" + region.name;
    li.textContent = region.label + " · lines " + region.start + "–" + region.end;
    return li;
  }));
  const build = view.stale ? null : view.build;
  const state = view.stale || view.badge === "Stopped" ? null : view.state;
  const calls = callLines(view.source).map(line =>
    build?.disassembly.find(i => i.sourceLine - build.lineOffset === line && /^ecall\b/.test(i.text)));
  const live = view.paused && state && view.pc != null;
  const at = i => live && calls[i] && BigInt(view.pc) === BigInt(calls[i].address);
  const reg = state?.registers;
  const atCall = live && build?.disassembly.some(i =>
    BigInt(i.address) === BigInt(view.pc) && /^ecall\b/.test(i.text));
  const service = atCall ? BigInt(reg.a7) : null;
  const write = service === 16n;
  const exit = service === 2n;
  const returned = live && view.lastStep?.syscall != null &&
    BigInt(view.lastStep.to) === BigInt(view.pc);
  const returnedService = returned ? BigInt(view.lastStep.syscall) : null;
  const writeReturned = returnedService === 16n;
  const writeFailed = writeReturned && BigInt.asIntN(64, BigInt(reg.a0)) < 0n;
  for (const [index, name] of ["write", "exit"].entries()) {
    const input = $("program-break-" + name);
    const line = callLines(view.source)[index];
    input.checked = view.breakpoints.lines.includes(line);
    input.disabled = view.busy || !line;
    set("program-address-" + name, calls[index] ? address(calls[index].address) : "Not resolved");
    input.closest("label").classList.toggle("program-active", !!at(index));
  }
  set("program-elf-entry", address(build?.elfMetadata?.entry));
  set("program-initial-pc", address(state?.initial?.pc));
  set("program-initial-sp", address(state?.initial?.sp));
  set("program-pc", address(state && view.pc));
  set("program-sp", address(reg?.sp));
  for (const name of ["a0", "a1", "a2", "a7"])
    set("program-" + name, name === "a1" ? address(reg?.[name]) : decimal(reg?.[name]));
  set("program-a0-role", write ? "File descriptor (1 = standard output)" : exit ? "Requested exit status" : writeFailed ? "Write return value (error)" : writeReturned ? "Bytes written (return value)" : returned ? "System call return value" : "Value");
  set("program-a1-role", write ? "Address of bytes to write" : "Value (shown as address)");
  set("program-a2-role", write ? "Number of bytes requested" : "Value");
  set("program-a7-role", atCall ? "xv6 service selector" : "Value");
  set("program-observation", view.stale ? "Source changed. Build or debug again for fresh observations." :
    write ? "Paused before write." : exit ? "Paused before exit." : atCall ? `Paused before ecall (xv6 service ${service}). This is not write or exit.` : writeReturned ? "Observed return to user code after write." : returned ? `Observed return to user code after ecall (xv6 service ${returnedService}).` :
    view.paused ? "Paused at a user instruction." : view.busy ? "Running the current program…" :
    view.badge === "Finished" ? state ? "Program finished; values shown are from the last observed pause, not exit register values." : "Program finished without a debugger pause." :
    view.badge === "Stopped" ? "Stopped. Start debugging for fresh observations." :
    view.badge === "Error" ? "Build or execution failed. Check the diagnostics." :
    "Choose Start debugging to observe the current program.");
  set("program-message-address", address(build?.messageAddress));
  const bytes = state?.message?.bytes;
  set("program-bytes", bytes ? bytes.map(b => b == null ? "??" : b.toString(16).padStart(2, "0")).join(" ") : "Not observed");
  set("program-ascii", bytes ? bytes.map(b => b === 10 ? "[LF]" : b == null ? "?" : b >= 32 && b <= 126 ? String.fromCharCode(b) : "[" + b.toString(16).padStart(2, "0") + "]").join("") : "Not observed");
  set("program-byte-count", state?.message ? state.message.length + " bytes in the linked message" + (state.message.length > 64 ? " (first 64 shown)" : "") : "");
  const output = view.stale ? "" : view.output;
  set("program-observed-output", output);
  set("program-output-detail", view.stale ? "Earlier output hidden until you run again." : !build ? "No current run output." : new TextEncoder().encode(output).length + " bytes in displayed UTF-8 output after serial normalization" + (output.endsWith("\n") ? " · ends with LF" : output ? " · no trailing LF" : ""));
  const phase = write ? "write" : writeReturned ? "return" : exit ? "exit" : "";
  panel.dataset.phase = phase;
  $("program-boundary").dataset.phase = phase;
}
