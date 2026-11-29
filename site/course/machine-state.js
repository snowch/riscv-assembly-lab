// Copyright © 2026 Christopher Snow
import { hex } from "./model.js";

export function renderMachineState(view) {
  const panel = document.getElementById("machine-state");
  panel.hidden = view.context.id !== "meet-the-machine";
  if (panel.hidden) return;

  const live = view.paused && !view.stale && view.pc != null && view.state;
  const pc = live ? BigInt(view.pc) : null;
  const instructions = live ? view.build?.disassembly ?? [] : [];
  const currentIndex = instructions.findIndex((instruction) => BigInt(instruction.address) === pc);
  const start = Math.max(0, currentIndex - 2);
  const memory = panel.querySelector("#machine-memory");
  memory.replaceChildren(...instructions.slice(start, start + 5).map((instruction) => {
    const item = document.createElement("li");
    const address = document.createElement("code");
    const operation = document.createElement("code");
    address.textContent = hex(instruction.address);
    operation.textContent = instruction.text;
    item.append(address, operation);
    if (BigInt(instruction.address) === pc) item.setAttribute("aria-current", "step");
    return item;
  }));
  for (const field of panel.querySelectorAll("[data-machine]")) {
    const register = field.dataset.machine;
    field.textContent = live
      ? register === "pc" ? hex(pc) : BigInt(view.state.registers[register]).toString()
      : "—";
  }

  const observation = panel.querySelector("#machine-observation");
  const message = view.stale
    ? "Source changed. Start stepping again to observe the edited program."
    : live
      ? `Paused at ${hex(pc)}. Next instruction: ${instructions[currentIndex]?.text ?? "see the debugger"}.`
      : "Start stepping to observe the processor state.";
  if (observation.textContent !== message) observation.textContent = message;

  const output = panel.querySelector("#machine-output");
  output.hidden = view.badge !== "Finished" || Boolean(view.stale);
  output.querySelector("span").textContent = view.output || "No console output";
}
