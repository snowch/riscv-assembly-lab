// Copyright © 2026 Christopher Snow
import { registerReading } from "./number-readings.js";

export const divisionPairs = {
  explore: [
    {label: "Signed 64-bit", width: 64, signed: true, quotient: ["div","t2"], remainder: ["rem","t3"]},
    {label: "Unsigned 64-bit", width: 64, signed: false, quotient: ["divu","t4"], remainder: ["remu","t5"]},
    {label: "Signed word", width: 32, signed: true, quotient: ["divw","t6"], remainder: ["remw","a1"]},
    {label: "Unsigned word", width: 32, signed: false, quotient: ["divuw","a2"], remainder: ["remuw","a3"]},
  ],
  exercise: [
    {label: "Signed 64-bit", width: 64, signed: true, quotient: ["div","t2"], remainder: ["rem","t3"]},
    {label: "Unsigned word", width: 32, signed: false, quotient: ["divuw","t4"], remainder: ["remuw","t5"]},
  ],
};

function reading(pair,value) {
  const convert = pair.signed ? BigInt.asIntN : BigInt.asUintN;
  return convert(pair.width, BigInt(value));
}

export function divisionReading(pair,value) {
  if (value == null) return null;
  const kind = pair.signed ? "Signed" : "Unsigned";
  const width = pair.width === 32 ? " low 32 bits" : " 64-bit";
  return {hex: registerReading(value).hex, decimal: kind + width + ": " + reading(pair,value)};
}

// A mathematical check on captured values, never a source of register values.
export function divisionRelation(pair,inputs,quotient,remainder) {
  if (quotient == null || remainder == null) return "Read both actual results to check the relation.";
  const [a,b] = inputs.map(value => reading(pair,value));
  const q = reading(pair,quotient), r = reading(pair,remainder);
  if (b === 0n) return "Zero divisor: the ISA defines this pair separately from ordinary division.";
  if (pair.signed && a === -(1n << BigInt(pair.width-1)) && b === -1n)
    return "Signed minimum divided by −1: the mathematical quotient exceeds the signed range. The ISA defines the minimum and a zero remainder.";
  const equal = a === q*b+r;
  return `${a} ${equal ? "=" : "≠"} (${q}) × (${b}) + (${r}). ${equal ? "The relation balances." : "The relation does not balance."}`;
}

export function divisionSlot(pairs,step) {
  if (!step || step.inputs[0]?.name !== "t0" || step.inputs[1]?.name !== "t1") return null;
  return pairs.flatMap(pair => [pair.quotient,pair.remainder])
    .find(([op,reg]) => op === step.operation && reg === step.destination)?.[1] ?? null;
}

export function createDivisionTracker() {
  let build = null, inputs = null, captured = {};
  return (currentBuild,registers,pairs,step,atResult=false) => {
    if (currentBuild !== build) {
      build = currentBuild;
      inputs = null;
      captured = {};
    }
    if (!build || !registers) return null;
    const current = ["t0","t1"].map(reg => registerReading(registers[reg]).hex);
    if (!inputs || current.some((value,i) => value !== inputs[i])) {
      inputs = current;
      captured = {};
    }
    const slot = divisionSlot(pairs,step);
    if (slot && step.after != null && step.inputs.every((input,i) => input.value === inputs[i]))
      captured[slot] = step.after;
    const values = atResult
      ? Object.fromEntries(pairs.flatMap(pair => [pair.quotient,pair.remainder]).map(([,reg]) => [reg,registerReading(registers[reg]).hex]))
      : {...captured};
    return {inputs,values};
  };
}

export function renderDivisionEvidence(root,activity,observation,atResult,visible) {
  root.hidden = !visible;
  root.querySelector("#division-evidence-status").textContent = atResult
    ? "Actual registers at inspect_result, grouped by their intended quotient and remainder roles."
    : "Each reading appears after its matching instruction is stepped. Old destination values may contain incoming register state.";
  for (const [draft,pairs] of Object.entries(divisionPairs)) {
    const list = root.querySelector(`[data-division-draft="${draft}"]`);
    list.hidden = draft !== activity;
    pairs.forEach((pair,index) => {
      const item = list.children[index];
      const values = draft === activity ? observation?.values : null;
      const q = values?.[pair.quotient[1]], r = values?.[pair.remainder[1]];
      for (const [kind,value] of [["quotient",q],["remainder",r]]) {
        const read = divisionReading(pair,value);
        item.querySelector(`[data-${kind}-hex]`).textContent = read?.hex ?? "—";
        item.querySelector(`[data-${kind}-decimal]`).textContent = read?.decimal ?? "Awaiting observation";
      }
      item.querySelector("[data-division-relation]").textContent = observation
        ? divisionRelation(pair,observation.inputs,q,r) : "";
    });
  }
}
