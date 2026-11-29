// Copyright © 2026 Christopher Snow
import { hex } from "./model.js";

let renderedBuild = null;
export function renderSourceInstructions(view) {
  const $ = (id) => document.getElementById(id);
  const panel = $("instruction-state");
  const buildPath = $("instruction-object").closest("figure");
  panel.hidden = buildPath.hidden = view.context.id !== "source-to-machine";
  if (panel.hidden) return;

  const build = view.stale ? null : view.build;
  const live = view.paused && Boolean(build) && view.pc != null && view.state;
  const pc = live ? BigInt(view.pc) : null;
  const listing = $("instruction-listing");
  if (build !== renderedBuild) {
    listing.replaceChildren();
    const lines = view.buildSource?.split("\n") ?? [];
    let group = null, previousLine = null;
    for (const instruction of build?.disassembly ?? []) {
      const line = instruction.sourceLine;
      if (group === null || previousLine !== line) {
        group = document.createElement("section");
        group.className = "instruction-source-group";
        group.dataset.sourceLine = line ?? "";
        const label = document.createElement("p");
        label.className = "instruction-source-label";
        label.textContent = line && lines[line - 1]
          ? `Line ${line} · ${lines[line - 1].trim()}`
          : "Source mapping unavailable";
        group.append(label);
        listing.append(group);
        previousLine = line;
      }
      const row = document.createElement("div");
      row.className = "instruction-row";
      row.dataset.address = hex(instruction.address);
      for (const [kind, value] of [
        ["address", hex(instruction.address)],
        ["bytes", instruction.bytes ?? "Bytes unavailable"],
        ["mnemonic", instruction.text],
      ]) {
        const field = document.createElement("code");
        field.className = "instruction-" + kind;
        field.textContent = value;
        row.append(field);
      }
      group.append(row);
    }
    renderedBuild = build;
  }
  let current = null;
  for (const row of listing.querySelectorAll(".instruction-row")) {
    if (pc !== null && row.dataset.address === hex(pc)) {
      row.setAttribute("aria-current", "step");
      current = row;
    } else row.removeAttribute("aria-current");
  }
  if (current) {
    const area = listing.getBoundingClientRect();
    const target = current.getBoundingClientRect();
    if (target.top < area.top || target.bottom > area.bottom)
      listing.scrollTop += target.top - area.top;
  }

  for (const field of panel.querySelectorAll("[data-instruction-register]")) {
    const name = field.dataset.instructionRegister;
    field.textContent = live
      ? name === "pc" ? hex(pc) : BigInt(view.state.registers[name]).toString()
      : "—";
  }
  const message = view.stale
    ? "Source changed. Start stepping to rebuild the listing."
    : live ? `Paused at ${hex(pc)}. ${current?.closest(".instruction-source-group").firstElementChild.textContent ?? "Source mapping unavailable"}.`
    : build ? "Listing from the current executable. Start stepping to observe the processor."
    : "Start stepping to build and observe the current program.";
  if ($("instruction-observation").textContent !== message)
    $("instruction-observation").textContent = message;
  $("instruction-object").textContent = build?.objectBytes != null
    ? `${build.objectBytes} bytes`
    : "—";
  const meta = build?.elfMetadata;
  $("instruction-elf").textContent = meta?.elfClass === 2 && meta.machine === 243
    ? `ELF64 · RISC-V · ${build.bytes} bytes`
    : "—";
  $("instruction-entry").textContent = meta ? `Entry ${hex(meta.entry)}` : "—";

  const output = $("instruction-output");
  output.hidden = view.badge !== "Finished" || Boolean(view.stale);
  output.querySelector("span").textContent = view.output || "No console output";
}
