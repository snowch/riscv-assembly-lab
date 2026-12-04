// Copyright © 2026 Christopher Snow
import { readFile } from "node:fs/promises";
export const MODULES = [
  [
    "fundamentals",
    "0",
    "First instructions",
    "Read operands, load starting values and follow instructions in order.",
  ],
  [
    "bits",
    "1",
    "Registers and readings",
    "Read the same register bits in several ways and work at 32 or 64 bits.",
  ],
  [
    "arithmetic",
    "2",
    "Arithmetic and range",
    "Check wrapping, carry and signed overflow without condition flags.",
  ],
  [
    "logic",
    "3",
    "Bits, shifts and masks",
    "Select fields and move bits while keeping their meaning clear.",
  ],
  [
    "branches",
    "4",
    "Comparisons and branches",
    "Compare registers directly and choose which instructions run.",
  ],
  [
    "loops",
    "5",
    "Loops",
    "Repeat useful work, test boundaries and make progress towards an end.",
  ],
  [
    "memory",
    "6",
    "Memory and transfer widths",
    "Follow byte addresses, load readings and stores of different widths.",
  ],
  [
    "arrays",
    "7",
    "Arrays, strings and pointers",
    "Scale an index, traverse a record and bound a byte scan.",
  ],
  [
    "multiply",
    "8",
    "Products and division",
    "Inspect both product halves, quotients, remainders and safe scaling.",
  ],
  [
    "functions",
    "9",
    "Functions and the stack",
    "Pass arguments, preserve values and keep nested returns working.",
  ],
  [
    "debugging",
    "10",
    "Debugging working code",
    "Set breakpoints, watch actual state and repair boundary, width and return mistakes.",
  ],
  [
    "c",
    "11",
    "C and real instructions",
    "Compile small C functions locally and inspect their real machine instructions.",
  ],
  [
    "c-edges",
    "12",
    "C at the boundaries",
    "Separate language guarantees, target widths and explicit overflow checks.",
  ],
  [
    "xv6",
    "13",
    "Working programs in xv6",
    "Use ELF entry and system calls to write a complete program, then integrate earlier skills in a trip calculation.",
  ],
  [
    "bare-metal",
    "14",
    "Bare-metal boot",
    "Boot the trip computer in WebAssembly and QEMU, then build the Raspberry Pi Pico 2 port.",
  ],
  [
    "appendices",
    "A",
    "Further readings",
    "Revisit two’s complement, compare Arm and RISC-V, and interpret floating-point bits.",
  ],
].map(([id, label, title, summary]) => ({ id, label, title, summary }));
const files = [
  "state-arithmetic",
  "control-memory",
  "products-functions",
  "debugging",
  "c-xv6-appendices",
];
export async function loadLessons() {
  const groups = await Promise.all(
    files.map((name) =>
      readFile(
        new URL(`../content/${name}.json`, import.meta.url),
        "utf8",
      ).then(JSON.parse),
    ),
  );
  return MODULES.flatMap((module) =>
    groups.flat().filter((lesson) => lesson.module === module.id),
  );
}
// #73/#79 owner-approved objective mapping. The superseded source/case
// records remain in loadLessons() for independent technical regression only;
// the published course and Playground examples use the canonical replacements.
export const chapterFourRetiredLessons = Object.freeze({
  "memory-bytes": ["4.1", "4.3", "4.7"],
  "loads-and-stores": ["4.2"],
  "load-widths": ["4.3"],
  "narrowing-stores": ["4.3"],
  "array-addresses": ["4.5"],
  "debug-load-width": ["4.3", "2.12"],
  "zero-terminated-strings": ["4.7", "4.9"],
  "sum-array": ["4.5"],
  "stopping-sentinel": ["2.11"],
  "debug-memory-boundary": ["4.4", "11.7"],
});
// #81/7336351158 explicit objective mappings. The saved-return-address
// investigation remains until the independent required XIV outcome is accepted.
// Counted loops and saturated additions remain until canonical VI.
export const chapterFiveRetiredLessons = Object.freeze({
  "calls-and-returns": ["5.1","5.2"],
  "preserving-return-address": ["5.4"],
  "stack-frames": ["5.3"],
  "recursive-progress": ["5.5"],
  "c-return-values": ["5.6"],
  "c-decisions": ["5.6"],
  "c-memory": ["5.7"],
  "c-integer-widths": ["5.7"],
  "c-overflow-contracts": ["5.6"],
});
// #76/7354415948: published I–III replacement scope. Preserve the complete
// historical source and challenge records in the independent technical corpus.
// Current shared-workbench regression cases have been moved to real canonical
// activities or still-current workbenches; retain the original technical corpus.
export const earlyRetiredLessons = Object.freeze({
  "addition": ["1.5", "2.3"],
  "constants-and-inputs": ["2.3"],
  "register-reuse": ["2.3"],
  "instruction-order": ["1.2", "2.3", "3.6"],
  "zero-register": ["1.2", "2.3"],
  "hexadecimal": ["2.1"],
  "signed-readings": ["2.2", "2.8"],
  "building-constants": ["3.4", "3.5"],
  "word-arithmetic": ["2.5"],
});
// Chapter VIII canonical representation and real transfer replacement. Retain
// the integer-only extraction program and cases in the technical corpus.
export const chapterEightRetiredLessons = Object.freeze({
  "floating-point-bits": ["8.1", "8.3", "2.7", "4.3"],
});
// Chapter XI canonical complete activities replace these legacy learner routes;
// original technical fixtures remain in loadLessons() for the corpus.
export const chapterElevenRetiredLessons = Object.freeze({
  "system-calls":["1.4","11.3","11.9"],
  "elf-entry":["1.3","5.1","5.2","11.2"],
  "memory-protection":["4.4","4.7","11.7"],
});
// Final owner-approved clean-break, #76 7406513070. Optional transfers and
// conceptual guide stay outside required canonical progression; these values
// describe objective disposition, never redirects or compatibility aliases.
export const finalRetiredLessons = Object.freeze({
  "addition-wraps": ["2.3"],
  "carry-without-flags": ["2.4"],
  "signed-overflow": ["2.4"],
  "elapsed-time": ["2.4"],
  "bit-masks": ["2.6"],
  "set-clear-toggle": ["2.6"],
  "logical-shifts": ["2.7"],
  "arithmetic-shifts": ["2.7"],
  "compare-values": ["2.8"],
  "signed-unsigned-comparison": ["2.8"],
  "branch-paths": ["2.9"],
  "choosing-maximum": ["2.9"],
  "counting-up": ["2.11", "4.5"],
  "counting-down": ["2.11"],
  "test-before-body": ["2.11", "14.3"],
  "products": ["2.12"],
  "high-products": ["2.12"],
  "division-remainders": ["2.13"],
  "safe-scaling": ["2.13"],
  "debug-loop-boundary": ["14.3"],
  "debug-return-address": ["14.3"],
  "c-loops": ["6.7"],
  "checked-addition": ["2.4", "5.6", "6.7"],
  "complete-assembly-program": ["1.1", "1.4", "1.7", "5.1"],
  "twos-complement": ["2.2"],
  "trip-computer": ["4.8", "5.2", "optional:playground#optional-record-transfer"],
  "boot-trip-computer": ["12.1", "12.7", "14.6", "optional:using-the-workbench#optional-baremetal-readings"],
  "riscv-and-arm": ["2.4", "2.5", "2.8", "optional:using-the-workbench#arm-comparison"],
});
export const retiredLessonIds = new Set([
  ...Object.keys(earlyRetiredLessons),
  ...Object.keys(chapterFourRetiredLessons),
  ...Object.keys(chapterFiveRetiredLessons),
  ...Object.keys(chapterEightRetiredLessons),
  ...Object.keys(chapterElevenRetiredLessons),
  ...Object.keys(finalRetiredLessons),
]);
export async function loadPublishedLegacyLessons() {
  return (await loadLessons()).filter(lesson => !retiredLessonIds.has(lesson.id));
}
export const REFERENCES = {
  integer: [
    "Base integer instructions",
    "https://docs.riscv.org/reference/isa/unpriv/rv32.html",
  ],
  rv64: [
    "RV64 integer instructions",
    "https://docs.riscv.org/reference/isa/unpriv/rv64.html",
  ],
  multiply: [
    "Multiplication and division extension",
    "https://docs.riscv.org/reference/isa/unpriv/m-st-ext.html",
  ],
  abi: [
    "RISC-V calling convention",
    "https://riscv-non-isa.github.io/riscv-elf-psabi-doc/",
  ],
  assembler: [
    "GNU assembler: RISC-V syntax",
    "https://sourceware.org/binutils/docs/as/RISC_002dV_002dDependent.html",
  ],
  xv6: [
    "The xv6 source used by this lab",
    "https://github.com/mit-pdos/xv6-riscv/tree/d7c0a1b7a703f7366942092f9cf421b6cd111a36",
  ],
  c: [
    "C language reference: public C23 draft",
    "https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3096.pdf",
  ],
  floating: [
    "IEEE floating-point representations",
    "https://docs.oracle.com/cd/E19059-01/stud.10/819-0499/ncg_math.html",
  ],
  "qemu-virt": [
    "QEMU’s RISC-V virt machine",
    "https://www.qemu.org/docs/master/system/riscv/virt.html",
  ],
  arm: ["Arm Assembly Lab", "https://snowch.github.io/assembly-lab/"],
};
