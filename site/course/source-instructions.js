// Copyright © 2026 Christopher Snow
import { hex } from "./model.js";
import { linkedInstruction } from "./debugging.js";
import { independentProgramId, resultLabel } from "./independent-program.js";

let renderedBuild = null;
export function renderSourceInstructions(view, lessonId = "source-to-machine") {
  const $ = (id) => document.getElementById(id);
  const panel = $("instruction-state");
  const buildPath = $("instruction-object")?.closest("figure");
  panel.hidden = view.context.id !== lessonId;
  if (buildPath) buildPath.hidden = panel.hidden;
  if (panel.hidden) return;

  const independent = lessonId === independentProgramId;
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
    if (!live) field.textContent = "—";
    else if (name === "pc") field.textContent = hex(pc);
    else {
      const value = BigInt(view.state.registers[name]);
      field.textContent = ((independent || lessonId === "focus-on-instructions") ? BigInt.asIntN(64, value) : value).toString();
    }
  }
  const checkpoint = linkedInstruction(build, resultLabel);
  if (independent) {
    const location = $("independent-breakpoint-status");
    const line = checkpoint?.sourceLine;
    const guidance = view.stale ? "Source changed. Build again to resolve inspect_result." :
      checkpoint ? `Linked to ${line ? "source line " + line + " at " : ""}${hex(checkpoint.address)}.` :
      build ? "No linked instruction named inspect_result. Check the label or select a numbered instruction line in the editor." :
      "Build to resolve this label.";
    if (location.textContent !== guidance) location.textContent = guidance;
  }
  if ($("instruction-checkpoint"))
    $("instruction-checkpoint").textContent = checkpoint == null ? "—" : hex(checkpoint.address);
  const atCheckpoint = pc !== null && checkpoint != null && pc === BigInt(checkpoint.address);
  const message = view.stale
    ? independent ? "Source changed. Start debugging again to resolve inspect_result." : "Source changed. Start stepping to rebuild the listing."
    : independent && view.badge === "Finished"
      ? "Program finished. Live register fields are cleared after termination. Empty console output does not prove the sum is correct."
    : live ? `Paused ${atCheckpoint ? "at inspect_result, " : "at "}${hex(pc)}. ${current?.closest(".instruction-source-group").firstElementChild.textContent ?? "Source mapping unavailable"}.`
    : build ? "Listing from the current executable. Start stepping to observe the processor."
    : independent ? "Start debugging or start stepping to observe the current program."
    : "Start stepping to build and observe the current program.";
  if ($("instruction-observation").textContent !== message)
    $("instruction-observation").textContent = message;
  if (buildPath) {
    $("instruction-object").textContent = build?.objectBytes != null
      ? `${build.objectBytes} bytes`
      : "—";
    const meta = build?.elfMetadata;
    $("instruction-elf").textContent = meta?.elfClass === 2 && meta.machine === 243
      ? `ELF64 · RISC-V · ${build.bytes} bytes`
      : "—";
    $("instruction-entry").textContent = meta ? `Entry ${hex(meta.entry)}` : "—";
  }

  const output = $("instruction-output");
  output.hidden = view.badge !== "Finished" || Boolean(view.stale);
  output.querySelector("span").textContent = view.output || "No console output";
}
