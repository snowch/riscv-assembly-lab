// Copyright © 2026 Christopher Snow
import { instructionCycleSchedule, selectedInstructionTiming } from "./multicycle-model.js";
import { linkedEncoding } from "./encoding-observation.js";

export const cycleTitle = {
  fetch: "Fetch IR", decode: "Decode and latch", sum: "Latch sum",
  address: "Latch address", "data-read": "Latch memory data",
  writeback: "Writeback and commit", "branch-commit": "Compare and commit",
};
const hex = value => "0x" + BigInt.asUintN(64, value).toString(16);
const signed = value => BigInt.asIntN(64, value).toString();
const reading = value => value === null ? "Unknown" : value === undefined ? "Not latched" : signed(value) + " (" + hex(value) + ")";

// A declared initial value is only applicable to this model when the linked
// program has no possible memory-writing instruction or extra system call.
function initialDeclaration(build, prediction) {
  if (prediction.path !== "load" || prediction.initial === null) return null;
  const words = build.disassembly.map(row=>linkedEncoding(build,row.address)?.word);
  const nonWriting = [0x03n,0x13n,0x17n,0x1bn,0x33n,0x37n,0x3bn,0x63n,0x67n,0x6fn];
  if (!words.every((word,index)=>word!=null && (nonWriting.includes(word&127n)
    || (index===words.length-1 && word===0x73n && words[index-1]===0x00200893n && words[index-2]===0x00000513n)))) return null;
  return {address:prediction.address,value:prediction.initial};
}
export function modelCycles(prediction,regs,build) {
  if (!prediction) return null;
  const registers=Object.fromEntries(Object.entries(regs).filter(([,value])=>value!=null).map(([name,value])=>[name,BigInt(value)]));
  return instructionCycleSchedule(prediction.decoded,registers,initialDeclaration(build,prediction));
}
const wires = {
  fetch:["pc-fetch"], decode:["fetch-decode","decode-registers"],
  sum:["alu-rs1","alu-rs2","alu-mux","alu-out"],
  address:["alu-rs1","alu-offset","alu-mux","alu-out"],
  "data-read":["load-address"], writeback:["alu-value","load-value","writeback","pc-four-input","sequential-candidate","sequential-selected","pc-output"],
  "branch-commit":["pc-four-input","branch-pc-input","branch-offset-input","branch-operands","branch-control","sequential-candidate","target-candidate","sequential-selected","target-selected","pc-output"],
};
const explanation = {
  fetch:"The current linked instruction enters the conceptual instruction latch.",
  decode:"The specified operands become available in the conceptual latches.",
  sum:"The ALU computes the low XLEN bits. The destination is not yet written.",
  address:"The ALU computes the effective byte address. No data value is latched yet.",
  "data-read":"The conceptual memory-data latch receives the applicable linked initial word, if known. This is not a live bus read.",
  writeback:"The design commits its predicted register write and next PC.",
  "branch-commit":"Compare the two operands and commit the selected next PC. No integer register write.",
};
export function renderCycle(root,cycle) {
  const get=id=>root.querySelector("#"+id);
  for(const row of root.querySelectorAll("[data-cycle-latch]")) {
    const key=row.dataset.cycleLatch,value=cycle.latches[key];
    row.textContent=key==="ir"&&value!=null?"0x"+value.toString(16).padStart(8,"0"):reading(value);
  }
  get("cycle-commit").textContent=cycle.committed
    ? "Conceptual commit: next PC "+(cycle.architecturalPc===null?"unknown":hex(cycle.architecturalPc))
      + (cycle.registerWrite?" · "+cycle.registerWrite.register+" = "+reading(cycle.registerWrite.value):" · No integer register write.")
    : "Model architectural PC stays "+hex(cycle.architecturalPc)+" · No destination write yet.";
  for(const path of root.querySelectorAll("[data-signal].selected-wire"))
    if(!wires[cycle.action].includes(path.dataset.signal))path.classList.remove("selected-wire");
  // The narrow groups retain the accepted labelled connections. Stage-specific
  // routing is shown in the wide diagram; the selected period describes latches.
  get("cycle-note").textContent=cycle.action==="branch-commit"
    ? explanation[cycle.action]+" Operands "+(cycle.latches.equal===null?"are unknown":cycle.latches.equal?"are equal":"differ")
      +". Target "+hex(cycle.latches.target)+", fall-through "+hex(cycle.latches.fallthrough)+"."
    : explanation[cycle.action];
}
export function mountTiming(root) {
  const single=root.querySelector("#single-period"),multi=root.querySelector("#multi-period"),result=root.querySelector("#model-time");
  function update(){
    const time=selectedInstructionTiming(Number(single.value),Number(multi.value));
    result.textContent=time?"Single-cycle: 3 × "+single.value+" ns = "+time.singleNs+" ns. Multi-cycle: 12 × "+multi.value+" ns = "+time.multiNs+" ns. These are assumed model periods.":"Enter positive finite model periods.";
  }
  single.addEventListener("input",update);
  multi.addEventListener("input",update);
  update();
}
