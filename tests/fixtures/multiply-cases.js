// Copyright © 2026 Christopher Snow
import { readFile } from "node:fs/promises";
const directory = new URL("../../content/chapter-2/", import.meta.url);
const read = file => readFile(new URL(file, directory), "utf8");

export const lesson = JSON.parse(await read("multiply-halves.json"));
export const starter = await read("multiply-halves.s");
export const exercise = await read("multiply-halves-exercise.s");
export const repaired = exercise.replace("mulh t4", "mulhu t4").replace("mul t6", "mulw t6");
export const operations = ["mul", "mulh", "mulhu", "mulhsu", "mulw"];
export const destinations = ["t2", "t3", "t4", "t5", "t6"];
export const bits = value => BigInt.asUintN(64, BigInt(value));

export function multiplyInputs(source, a, b) {
  return source.replace(/li t0,[^\n]+/, "li t0," + a).replace(/li t1,[^\n]+/, "li t1," + b);
}

export function productOracle(a, b) {
  const u = bits(a);
  const v = bits(b);
  const s = BigInt.asIntN(64, u);
  const t = BigInt.asIntN(64, v);
  const word = BigInt.asIntN(32, BigInt.asUintN(32, u) * BigInt.asUintN(32, v));
  return [u * v, s * t >> 64n, u * v >> 64n, s * v >> 64n, word].map(bits);
}

export const wrongCases = [
  {source: exercise.replace("mul t6", "mulw t6"), input: ["-1", "2"], wrongIndex: 2},
  {source: exercise.replace("mulh t4", "mulhu t4"), input: ["0x100000001", "3"], wrongIndex: 4},
];
