// Copyright © 2026 Christopher Snow
import {decodeBJ, decodeIS, decodeRAdd, pcRelative} from "./encoding-observation.js";
import {readElf} from "./elf.js";

export const datapathStages = ["Read and decode", "Select and compute", "Select writeback and next PC"];
const unsigned = value => BigInt.asUintN(64, value);
const hex = value => "0x" + unsigned(value).toString(16);
const signed = value => BigInt.asIntN(64, value).toString();
const regName = value => value === "zero" ? "x0" : value;
const reading = (registers, name) => registers?.[name] == null ? null : unsigned(BigInt(registers[name]));

function initialWord(build, address) {
  if (!build?.elf) return null;
  const image = readElf(build.elf);
  const symbol = image.symbols.get("lesson_data");
  const data = image.sections.find(section => section.name === ".data");
  if (!symbol || !data || symbol.section !== data.index || data.type !== 1 ||
      !(data.flags & 2) || data.offset + data.size > image.bytes.length ||
      symbol.value < data.address || symbol.value >= data.address + data.size ||
      address < BigInt(symbol.value) ||
      address + 8n > BigInt(Math.min(symbol.value + 24, data.address + data.size)) ||
      address % 8n !== 0n) return null;
  return image.view.getBigUint64(image.offset(Number(address)), true);
}

export function datapathPrediction(evidence, registers, build) {
  const decoded = decodeRAdd(evidence) ?? decodeIS(evidence) ?? decodeBJ(evidence);
  if (!decoded || !["ADD", "LD", "BEQ", "BNE"].includes(decoded.operation)) return null;
  const left = reading(registers, decoded.rs1);
  const right = decoded.rs2 ? reading(registers, decoded.rs2) : null;
  if (left === null || (decoded.rs2 && right === null)) return null;
  const next = unsigned(decoded.pc + 4n);
  if (decoded.operation === "ADD") {
    return {decoded, left, right, path:"add", next, sum:unsigned(left + right)};
  }
  if (decoded.operation === "LD") {
    const address = unsigned(left + decoded.immediate);
    return {decoded, left, right, path:"load", next, address, initial:initialWord(build, address)};
  }
  const {target, fallthrough} = pcRelative(decoded);
  const equal = left === right;
  const taken = decoded.operation === "BEQ" ? equal : !equal;
  return {decoded, left, right, path:"branch", equal, taken, target, fallthrough, next:taken ? target : fallthrough};
}

export function datapathText(prediction) {
  const {decoded, left, right, path, next} = prediction;
  const destination = decoded.rd ? regName(decoded.rd) : null;
  const nextPath = path === "branch" && prediction.taken ? "branch target" : "PC + 4";
  const writeback = path === "add" ? "ALU result" : path === "load" ? "Memory value" : "Inactive";
  const writeEnabled = path === "branch" ? "Off" : decoded.rd === "zero" ? "On. x0 discards writes" : "On";
  const initial = path !== "load" ? "" : prediction.initial === null
    ? "No initial word from the linked lesson data is available at this address."
    : "Linked initial data word " + signed(prediction.initial) + " (" + hex(prediction.initial) + ").";
  const read = decoded.operation + " uses " + regName(decoded.rs1) + " = " + signed(left)
    + (decoded.rs2 ? " and " + regName(decoded.rs2) + " = " + signed(right)
      : " and sign-extended offset " + decoded.immediate) + ". Linked word " + "0x" + decoded.word.toString(16).padStart(8,"0") + ".";
  const compute = path === "add"
    ? "The ALU adds the register values. Predicted low 64 bits " + signed(prediction.sum) + "."
    : path === "load"
      ? "The ALU computes address " + hex(prediction.address) + ". " + initial
      : "The equality comparator reads " + regName(decoded.rs1) + " = " + signed(left)
        + " and " + regName(decoded.rs2) + " = " + signed(right) + " (" + (prediction.equal ? "equal" : "different")
        + "). The target adder adds current PC " + hex(decoded.pc) + " and signed branch offset " + decoded.immediate
        + " to form " + hex(prediction.target) + ". PC + 4 forms " + hex(prediction.fallthrough) + ".";
  const effect = path === "branch" ? "No integer register write. "
    : decoded.rd === "zero" ? "x0 discards the destination write. "
    : path === "add" ? destination + " receives the ALU result " + signed(prediction.sum) + ". "
    : destination + " receives the memory value. ";
  return {
    stages:[read, compute, "Conceptual prediction. " + effect + "Next PC selects " + nextPath + " at " + hex(next) + "."],
    controls:[
      path === "add" ? "Register rs2" : path === "load" ? "Signed I immediate" : "Inactive",
      path === "branch" ? "Separate equality comparator and target adder" : path === "load" ? "Add to form address" : "Add register values",
      path === "load" ? "On" : "Off",
      writeback,
      writeEnabled,
      nextPath + " → " + hex(next),
    ],
    active: path === "branch" ? "PC + signed branch offset forms the target. Equality comparator controls next-PC selection: " + nextPath + "."
      : path === "load" ? "Base + immediate → data memory → writeback" : "Register operands → ALU → writeback",
    initial,
  };
}

export function renderDatapath(root, prediction) {
  const diagram = root.querySelector("#datapath-diagram");
  if (!prediction) {
    delete diagram.dataset.path;
    delete diagram.dataset.pcPath;
    return;
  }
  const detail = datapathText(prediction);
  diagram.dataset.path = prediction.path;
  diagram.dataset.pcPath = prediction.taken ? "target" : "sequential";
  diagram.querySelector("#datapath-route").textContent = detail.active;
  diagram.querySelector("[data-datapath-next]").textContent = prediction.taken ? "Branch target" : "PC + 4";
  [...diagram.querySelectorAll("[data-datapath-control]")].forEach((el, i) => { el.textContent = detail.controls[i]; });
  diagram.querySelectorAll("[data-datapath-block]").forEach(el => {
    const modes = el.dataset.datapathBlock.split(" ");
    el.classList.toggle("selected-block", modes.includes("all") || modes.includes(prediction.path));
  });
  diagram.querySelectorAll("[data-datapath-wire]").forEach(el => {
    const paths = el.dataset.datapathWire.split(" ");
    el.classList.toggle("selected-wire", paths.includes("all") || paths.includes(prediction.path)
      || paths.includes(diagram.dataset.pcPath));
  });
}
