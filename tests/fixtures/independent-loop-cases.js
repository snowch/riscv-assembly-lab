// Copyright © 2026 Christopher Snow
// Runtime qualification reads the staged exact faulty #70 unit 3.9 program.
import { readFile } from "node:fs/promises";
const content = new URL("../../content/chapter-3/", import.meta.url);
export const starter = await readFile(new URL("independent-loop-decode.s", content), "utf8");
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
