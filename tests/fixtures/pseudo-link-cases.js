// Copyright © 2026 Christopher Snow
// Technical qualification reads the staged architect-specified 3.5 source
// and visible edits; not a published lesson or automatic learner grader.
import { readFile } from "node:fs/promises";
const content = new URL("../../content/chapter-3/", import.meta.url);
export const starter = await readFile(new URL("pseudo-instructions-and-linking.s", content), "utf8");
export const lesson = { id: "pseudo-link-qualification", kind: "program", language: "asm", inspectObject: true };
export const base = { first: 2047, second: 2048, datum: "datum_a", callee: "add_one" };
export const worked = [base, ...[2048, -2048, -2049].map(first => ({ ...base, first })),
  { ...base, datum: "datum_b" }, { ...base, callee: "add_two" }];
export const fresh = [
  { first: 2048, second: -2049, datum: "datum_b", callee: "add_two" },
  { first: -2048, second: 2047, datum: "datum_a", callee: "add_one" },
  { first: -2049, second: 0, datum: "datum_b", callee: "add_one" },
  { first: 0, second: 4097, datum: "datum_a", callee: "add_two" },
];
export const sourceFor = c => starter.replace("li t0,2047", `li t0,${c.first}`)
  .replace("li t1,2048", `li t1,${c.second}`).replace("la t2,datum_a", `la t2,${c.datum}`)
  .replace("call add_one", `call ${c.callee}`);
export const u64 = value => BigInt.asUintN(64, BigInt(value));
export const liCount = n => n >= -2048 && n <= 2047 ? 1 : 2;
export const lineOf = (source, statement) => source.split("\n").findIndex(line => line.trim() === statement) + 1;
