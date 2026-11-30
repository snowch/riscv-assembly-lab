// Copyright © 2026 Christopher Snow
import { readFile } from "node:fs/promises";
const directory = new URL("../../content/chapter-2/", import.meta.url);
const read = file => readFile(new URL(file, directory), "utf8");

export const lesson = JSON.parse(await read("divide-and-remainder.json"));
export const starter = await read("divide-and-remainder.s");
export const exercise = await read("divide-and-remainder-exercise.s");
export const repaired = exercise.replace("divu t2", "div t2").replace("remu t3", "rem t3");
export const destinations = lesson.arithmeticResults;
export const exerciseDestinations = ["t2", "t3", "t4", "t5"];
export const bits = value => BigInt.asUintN(64, BigInt(value));
export const withInputs = (source,a,b) => source.replace(/li t0,[^\n]+/, "li t0," + a).replace(/li t1,[^\n]+/, "li t1," + b);

function pair(a,b,width,signed) {
  const interpret = signed ? BigInt.asIntN : BigInt.asUintN;
  const left = interpret(width, BigInt(a)), right = interpret(width, BigInt(b));
  const quotient = right === 0n ? -1n : left / right;
  const remainder = right === 0n ? left : left % right;
  return [quotient,remainder].map(value => bits(BigInt.asIntN(width,value)));
}
export function divisionOracle(a,b,exercise=false) {
  const signed = pair(a,b,64,true), unsignedWord = pair(a,b,32,false);
  return exercise ? [...signed,...unsignedWord] : [...signed,...pair(a,b,64,false),...pair(a,b,32,true),...unsignedWord];
}

export const wrongCases = [
  {source: exercise.replace("remu t3","rem t3"), input: ["-11","4"], wrongIndex: 0},
  {source: exercise.replace("divu t2","div t2"), input: ["-11","4"], wrongIndex: 1},
];
