// Copyright © 2026 Christopher Snow
// Exact complete faulty program from the approved #70 unit 3.9 specification.
export const starter = `.option norvc
.text
.globl _start
_start:
    addi t0,x0,3
    addi t1,x0,4
    addi t2,x0,0
loop:
    beq t0,x0,inspect_result
    sub t2,t2,t1
    addi t0,t0,-1
    jal x0,loop
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
`;
export const lesson = {
  id: "independent-loop-qualification",
  kind: "program",
  language: "asm",
  numberReadings: "arithmetic",
};
export const worked = { count: 3, increment: 4, product: 12, steps: 13 };
export const fresh = [
  { count: 0, increment: 9, product: 0, steps: 1 },
  { count: 1, increment: -8, product: -8, steps: 5 },
  { count: 4, increment: 5, product: 20, steps: 17 },
  { count: 5, increment: -3, product: -15, steps: 21 },
  { count: 3, increment: 0, product: 0, steps: 13 },
  { count: 20, increment: 2047, product: 40940, steps: 81 },
  { count: 20, increment: -2048, product: -40960, steps: 81 },
];
export function sourceFor(input, repaired) {
  if (!Number.isInteger(input.count) || input.count < 0 || input.count > 20)
    throw new RangeError("Fixture count must be 0–20");
  if (!Number.isInteger(input.increment) || input.increment < -2048 || input.increment > 2047)
    throw new RangeError("Fixture increment must fit a signed 12-bit immediate");
  return starter.replace("addi t0,x0,3", `addi t0,x0,${input.count}`)
    .replace("addi t1,x0,4", `addi t1,x0,${input.increment}`)
    .replace("sub t2,t2,t1", repaired ? "add t2,t2,t1" : "sub t2,t2,t1");
}
export const words = repaired => [
  0x00028863n, repaired ? 0x006383b3n : 0x406383b3n, 0xfff28293n, 0xff5ff06fn,
];
export const unsigned = value => BigInt.asUintN(64, BigInt(value));
