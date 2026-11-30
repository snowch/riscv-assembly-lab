// Copyright © 2026 Christopher Snow
import {readFile} from "node:fs/promises";
const directory = new URL("../../content/chapter-2/",import.meta.url);
const read = file => readFile(new URL(file,directory),"utf8");
export const lesson = JSON.parse(await read("decimal-digit-counter.json"));
export const scaffold = await read("decimal-digit-counter.s");
export const reference = await read("decimal-digit-counter-reference.s");
export const broken = await read("decimal-digit-counter-exercise.s");
export const signed = reference.replace("divu t1,t1,t3","div t1,t1,t3");
export const alternative = `.option norvc
.text
.globl _start
_start:
    li t0,100
    addi t1,t0,0
    addi t2,x0,1
    addi t3,x0,10
    addi t4,x0,0
more_digits: divu t1,t1,t3
    beq t1,x0,inspect_result
    addi t2,t2,1
    jal x0,more_digits
inspect_result: addi a0,x0,0
    addi a7,x0,2
    ecall
`;
export const withInput = (source,input) => source.replace(/li t0,[^\n]+/,"li t0,"+input);
export const cases = lesson.workedCases.rows;
