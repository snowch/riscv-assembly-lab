// Copyright © 2026 Christopher Snow
// Complete #70 unit 3.6 specification source for runtime qualification.
export const starter = `.option norvc
.text
.globl _start
_start:
    addi t0,x0,7
    addi t1,x0,5
    addi t2,x0,99
    addi t3,x0,12
    addi t4,x0,77
    add t2,t0,t1
    beq t2,t3,matched
    addi t4,x0,0
    jal x0,inspect_result
matched:
    addi t4,x0,1
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
`;
export const lesson = {
  id: "fetch-next-pc-qualification",
  kind: "program",
  language: "asm",
  numberReadings: "arithmetic",
};
export const worked = [
  { a: 7, b: 5, compare: 12, sum: 12, result: 1 },
  { a: 7, b: 4, compare: 12, sum: 11, result: 0 },
];
export const repaired = [
  { a: 7, b: 5, compare: 12, sum: 12, result: 0 },
  { a: 7, b: 4, compare: 12, sum: 11, result: 1 },
  { a: 0, b: 0, compare: 0, sum: 0, result: 0 },
  { a: -4, b: 2, compare: -2, sum: -2, result: 0 },
  { a: -4, b: 2, compare: -1, sum: -2, result: 1 },
  { a: 2047, b: 1, compare: -2048, sum: 2048, result: 1 },
  { a: -1, b: 1, compare: 0, sum: 0, result: 0, wrap: true },
].map(input => ({ ...input, branch: "bne" }));

export function sourceFor(input, branch = input.branch ?? "beq") {
  const t0 = input.wrap ? "li t0,0xffffffffffffffff" : `addi t0,x0,${input.a}`;
  const t1 = input.wrap ? "li t1,1" : `addi t1,x0,${input.b}`;
  return starter.replace("addi t0,x0,7", t0)
    .replace("addi t1,x0,5", t1)
    .replace("addi t3,x0,12", `addi t3,x0,${input.compare}`)
    .replace("beq t2,t3,matched", `${branch} t2,t3,matched`);
}
export const unsigned = value => BigInt.asUintN(64, BigInt(value));
export const addWord = 0x006283b3n;
export const branchWord = branch => branch === "beq" ? 0x01c38663n : 0x01c39663n;
