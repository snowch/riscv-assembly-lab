// Copyright © 2026 Christopher Snow
// The specified non-overlapped teaching design, evaluated at a paused instruction.
// Latches and commits are conceptual predictions; no emulator execution occurs here.
import { pcRelative } from "./encoding-observation.js";

const unsigned = value => BigInt.asUintN(64, value);
const register = (registers, name) => name === "zero" ? 0n : registers[name] ?? null;
const plus = (a, b) => a === null || b === null ? null : unsigned(a + b);

export function instructionCycleSchedule(decoded, registers, declaration = null) {
  if (!decoded || !["ADD", "LD", "BEQ", "BNE"].includes(decoded.operation)) return null;
  const { operation, pc, word, rs1, rs2, rd, immediate } = decoded;
  const a = register(registers, rs1);
  const b = operation === "LD" ? immediate : register(registers, rs2);
  const sequential = unsigned(pc + 4n);
  const cycles = [];
  let latches = {};
  function period(action, changes = {}, commit = null) {
    latches = { ...latches, ...changes };
    cycles.push({
      cycle: cycles.length + 1, action, latches,
      architecturalPc: commit ? commit.nextPc : pc,
      registerWrite: commit?.registerWrite ?? null,
      committed: commit !== null,
    });
  }

  period("fetch", { ir: word });
  period("decode", operation === "LD" ? { a, immediate } :
    { a, b, ...(operation === "BEQ" || operation === "BNE" ? { immediate } : {}) });
  if (operation === "ADD" || operation === "LD") {
    const aluResult = plus(a, b);
    period(operation === "ADD" ? "sum" : "address", { aluResult });
    let value = aluResult;
    if (operation === "LD") {
      // Caller must independently establish an applicable visible initial
      // declaration. An absent or mismatched declaration leaves data unknown.
      value = aluResult !== null && declaration?.address === aluResult
        ? declaration.value ?? null : null;
      period("data-read", { memoryData: value });
    }
    period("writeback", {}, {
      nextPc: sequential,
      registerWrite: rd === "zero" ? null : { register: rd, value },
    });
  } else {
    const { target, fallthrough } = pcRelative(decoded);
    const equal = a === null || b === null ? null : a === b;
    const taken = equal === null ? null : operation === "BEQ" ? equal : !equal;
    period("branch-commit", { equal, taken, target, fallthrough }, {
      nextPc: taken === null ? null : taken ? target : fallthrough,
      registerWrite: null,
    });
  }
  return cycles;
}

// Fixed subset: one ADD, one LD, one conditional branch, excluding setup/exit.
export function selectedInstructionTiming(singlePeriodNs, multiPeriodNs) {
  if (![singlePeriodNs, multiPeriodNs].every(n => Number.isFinite(n) && n > 0)) return null;
  return {
    singleCycles: 3, multiCycles: 12,
    singleNs: 3 * singlePeriodNs, multiNs: 12 * multiPeriodNs,
  };
}
