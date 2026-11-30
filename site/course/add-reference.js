// Copyright © 2026 Christopher Snow
// The reference explains the canonical ADD's operand fields only. Other
// instructions are still executable but do not acquire an invented diagram.
export function addLine(source) {
  const lines = source.split("\n").flatMap((line, index) =>
    /^\s*add\s+[^#]+(?:#.*)?$/.test(line) ? [index + 1] : []);
  return lines.length === 1 ? lines[0] : null;
}

export function decodeReferenceAdd(build, source) {
  const line = addLine(source);
  if (!build || line === null) return null;
  const mapped = build.disassembly.filter(i => i.sourceLine - build.lineOffset === line);
  if (mapped.length !== 1) return null;
  const i = mapped[0], bytes = i.bytes?.split(" ");
  if (bytes?.length !== 4 || !bytes.every(b => /^[0-9a-f]{2}$/i.test(b))) return null;
  const word = bytes.reduce((n, b, index) => n | (parseInt(b, 16) << (8 * index)), 0) >>> 0;
  const rd = (word >>> 7) & 31, rs1 = (word >>> 15) & 31, rs2 = (word >>> 20) & 31;
  if ((word & 0xfe00707f) !== 0x33 || rd !== 7 || rs1 !== 5 || rs2 !== 6) return null;
  return { address: BigInt(i.address), bytes: i.bytes, word, rd, rs1, rs2 };
}

const dec = n => n == null ? "—" : BigInt.asIntN(64, BigInt(n)).toString();
const addr = n => n == null ? "—" : "0x" + BigInt(n).toString(16);
const bits = n => n.toString(2).padStart(5, "0");
export const modelSum = (a,b) => BigInt.asIntN(64, BigInt(a) + BigInt(b)).toString();

export function createAddObservation() {
  let build = null, before = null, after = null;
  return {
    update(view) {
      // Stale source, a new executable, stop/error and context switches invalidate
      // our pair. Undoing a source edit must not resurrect a previous observation.
      const current = view.stale || view.context.id !== "add-inside-processor" ||
        ["Stopped", "Error"].includes(view.badge) ? null : view.build;
      if (current !== build || !current) {
        build = current;
        before = after = null;
      }
      const instruction = decodeReferenceAdd(build, view.source);
      const live = view.paused && !view.busy && view.state && view.pc != null;
      const pc = live ? BigInt(view.pc) : null;
      if (instruction && live) {
        if (pc === instruction.address) {
          // Repeated view notifications at the same pause preserve model stage.
          if (before?.state !== view.state) {
            before = { pc, state: view.state };
            after = null;
          }
        } else if (before && pc === instruction.address + 4n && view.lastStep &&
            BigInt(view.lastStep.from) === instruction.address &&
            BigInt(view.lastStep.to) === pc) {
          after = { pc, state: view.state };
        }
      }
      return { instruction, before, after, pc };
    }
  };
}

export function mountAddReference() {
  const panel = document.getElementById("add-state");
  const $ = id => document.getElementById(id);
  const set = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
  const observation = createAddObservation();
  let current = null, stage = 0, lastBefore = null;
  const names = ["Decode", "Read operands", "ALU addition", "Write-back"];
  function drawModel() {
    const available = !!current?.before && !!current.instruction;
    const model = $("add-model");
    model.hidden = !available;
    $("add-model-unavailable").hidden = available;
    if (!available) return;
    const { instruction, before, after } = current;
    const r = before.state.registers;
    const lhs = dec(r.t0), rhs = dec(r.t1), sum = modelSum(r.t0, r.t1);
    model.dataset.stage = stage;
    set("add-stage-label", `${stage + 1} of 4 · ${names[stage]}`);
    const descriptions = [
      "The instruction selects ADD and identifies source registers x5 and x6 and destination x7.",
      `The register file supplies the two observed input values: t0 = ${lhs}, t1 = ${rhs}.`,
      `The conceptual ALU adds ${lhs} and ${rhs}. Its model result is ${sum} in 64 bits.`,
      `The model writes ${sum} to t2, the destination. ${after ? "Compare it with the observed after-ADD value above." : "Use the machine Step instruction control to observe the actual write."}`,
    ];
    set("add-model-description", descriptions[stage]);
    set("add-model-rs1", stage >= 1 ? lhs : "Selected");
    set("add-model-rs2", stage >= 1 ? rhs : "Selected");
    set("add-model-alu", stage >= 2 ? `${lhs} + ${rhs} = ${sum}` : "Waiting for operands");
    set("add-model-rd", stage >= 3 ? `${sum} (model)` : "Not written in model");
    set("add-model-registers", `rs1: x${instruction.rs1} (t0) · rs2: x${instruction.rs2} (t1) · rd: x${instruction.rd} (t2)`);
    // Keep a focused control in the tab order at either end of the model.
    // Native disabled would drop keyboard focus when Next reaches the last stage.
    $("add-model-prev").setAttribute("aria-disabled", String(stage === 0));
    $("add-model-next").setAttribute("aria-disabled", String(stage === 3));
    $("add-model-reset").setAttribute("aria-disabled", String(stage === 0));
  }
  function moveStage(next) {
    if (!current?.before || next < 0 || next > 3 || next === stage) return;
    stage = next;
    drawModel();
  }
  $("add-model-prev").addEventListener("click", () => moveStage(stage-1));
  $("add-model-next").addEventListener("click", () => moveStage(stage+1));
  $("add-model-reset").addEventListener("click", () => moveStage(0));
  return view => {
    panel.hidden = view.context.id !== "add-inside-processor";
    $("add-model-frame").hidden = panel.hidden;
    $("add-encoding").hidden = panel.hidden;
    current = observation.update(view);
    if (panel.hidden) return;
    const { instruction, before, after, pc } = current;
    if (before !== lastBefore) { stage = 0; lastBefore = before; }
    const line = addLine(view.source), checkbox = $("add-break-before");
    checkbox.disabled = view.busy || line === null;
    checkbox.checked = view.breakpoints.lines.includes(line);
    $("add-break-before").closest("label").classList.toggle("add-current", !!instruction && pc === instruction.address);
    set("add-address", addr(instruction?.address));
    set("add-current-pc", addr(pc));
    set("add-machine-word", instruction ? "0x" + instruction.word.toString(16).padStart(8,"0") : "—");
    set("add-machine-bytes", instruction?.bytes ?? "—");
    for (const field of ["rs1","rs2","rd"])
      set("add-field-"+field, instruction ? bits(instruction[field]) + " · x" + instruction[field] : "—");
    for (const [moment, pair] of [["before",before],["after",after]]) {
      set("add-"+moment+"-pc", addr(pair?.pc));
      for (const reg of ["t0","t1","t2"])
        set("add-"+moment+"-"+reg, dec(pair?.state.registers[reg]));
    }
    set("add-prior-hex", before ? "0x" + BigInt.asUintN(64, BigInt(before.state.registers.t2)).toString(16).padStart(16,"0") : "—");
    const immediate = $("add-immediate");
    const beforeLive = before && instruction && pc === instruction.address;
    const afterLive = after && before && pc === after.pc && view.lastStep &&
      BigInt(view.lastStep.from) === instruction?.address && BigInt(view.lastStep.to) === pc;
    immediate.hidden = !(beforeLive || afterLive);
    set("add-immediate", afterLive ? `ADD: ${dec(before.state.registers.t0)} + ${dec(before.state.registers.t1)} → t2 = ${dec(after.state.registers.t2)}` : beforeLive ? `Actual inputs: t0 = ${dec(before.state.registers.t0)} · t1 = ${dec(before.state.registers.t1)}` : "");
    const status = view.stale ? "Source changed. Start debugging again for fresh observations." :
      view.badge === "Stopped" ? "Stopped. Start debugging for fresh observations." :
      view.badge === "Error" ? "Build or execution failed. Check the diagnostics." :
      view.build && !instruction ? "Explanation unavailable: the linked source does not contain the supported ADD with t0, t1 and t2." :
      view.busy ? "Running the current program…" :
      instruction && pc === instruction.address ? "Paused before ADD. Predict the value t2 will contain after ADD. Step instruction once and compare it with the After ADD column." :
      after && pc === after.pc ? "Observed one machine instruction after ADD." :
      after ? "The table retains the recorded before/after ADD pauses, not exit register values." :
      before ? "Before-ADD observation recorded. Step ADD at its breakpoint to observe the result." :
      "Choose Start debugging to observe ADD.";
    set("add-observation", status);
    const output = $("add-output");
    output.hidden = view.stale || view.badge !== "Finished";
    output.textContent = view.output || "No console output.";
    drawModel();
  };
}
