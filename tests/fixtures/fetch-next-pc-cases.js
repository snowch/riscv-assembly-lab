// Copyright © 2026 Christopher Snow
// Runtime qualification reads the staged complete #70 unit 3.6 source.
import { readFile } from "node:fs/promises";
const content = new URL("../../content/chapter-3/", import.meta.url);
export const starter = await readFile(new URL("fetch-to-next-pc.s", content), "utf8");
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
