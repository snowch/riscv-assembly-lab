// Copyright © 2026 Christopher Snow
// Complete unit 3.7 source from #70, for runtime qualification.
export const starter = `.option norvc
.data
.balign 8
lesson_data:
    .dword 23,12,19
.text
.globl _start
_start:
    addi t1,x0,7
    addi t2,x0,5
    addi t3,x0,99
    addi t4,x0,88
    addi t5,x0,77
    la t0,lesson_data
    add t3,t1,t2
    ld t4,8(t0)
    beq t3,t4,matched
    addi t5,x0,0
    jal x0,inspect_result
matched:
    addi t5,x0,1
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
`;

export const lesson = {
  id: "datapath-qualification",
  kind: "program",
  language: "asm",
  numberReadings: "arithmetic",
};
export const worked = [
  { a: 7, b: 5, data: 12, sum: 12, loaded: 12, result: 1 },
  { a: 7, b: 4, data: 12, sum: 11, loaded: 12, result: 0 },
];
export const offsets = [
  { ...worked[0], offset: 16, loaded: 19, result: 0 },
  { ...worked[0], base: 8, offset: -8, loaded: 23, result: 0 },
];
export const repaired = [
  { a: 7, b: 5, data: 12, sum: 12, loaded: 12, result: 0 },
  { a: 7, b: 4, data: 12, sum: 11, loaded: 12, result: 1 },
  { a: -4, b: 2, data: -2, sum: -2, loaded: -2, result: 0 },
  { a: -4, b: 2, data: -1, sum: -2, loaded: -1, result: 1 },
  { a: 0, b: 0, data: 0, sum: 0, loaded: 0, result: 0 },
  { a: 2047, b: 1, data: 2049, sum: 2048, loaded: 2049, result: 1 },
];


// Unit 3.8 reuses the exact complete 3.7 source with distinct fresh inputs.
export const multicycleFresh = [
  { a: 3, b: 6, data: 9, sum: 9, loaded: 9, result: 0 },
  { a: 3, b: 6, data: 8, sum: 9, loaded: 8, result: 1 },
  { a: -7, b: 2, data: -5, sum: -5, loaded: -5, result: 0 },
  { a: 0, b: 0, data: 1, sum: 0, loaded: 1, result: 1 },
];

export function sourceFor(input, branch = "beq") {
  return starter.replace(".dword 23,12,19", `.dword 23,${input.data},19`)
    .replace("addi t1,x0,7", `addi t1,x0,${input.a}`)
    .replace("addi t2,x0,5", `addi t2,x0,${input.b}`)
    .replace("la t0,lesson_data", input.base ? "la t0,lesson_data+8" : "la t0,lesson_data")
    .replace("ld t4,8(t0)", `ld t4,${input.offset ?? 8}(t0)`)
    .replace("beq t3,t4,matched", `${branch} t3,t4,matched`);
}

export const unsigned = value => BigInt.asUintN(64, BigInt(value));
export const addWord = 0x00730e33n;
export const loadWord = input => ({ 8: 0x0082be83n, 16: 0x0102be83n, "-8": 0xff82be83n })[input.offset ?? 8];
export const branchWord = branch => branch === "beq" ? 0x01de0663n : 0x01de1663n;
export const loadLine = source => source.split("\n").findIndex(line => line.trim().startsWith("ld t4,")) + 1;
