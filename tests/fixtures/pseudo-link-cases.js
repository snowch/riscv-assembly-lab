// Copyright © 2026 Christopher Snow
// Non-UI technical fixtures only. Exact architect-specified 3.5 program and
// visible source edits; not a published lesson or an automatic learner grader.
export const starter = `.option norvc
.option norelax
.option nopic
.data
.balign 8
datum_a:
    .dword 17
datum_b:
    .dword 29
.text
.globl _start
_start:
    li t0,2047
    li t1,2048
    la t2,datum_a
    call add_one
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
add_one:
    addi t0,t0,1
    ret
add_two:
    addi t0,t0,2
    ret
`;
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
