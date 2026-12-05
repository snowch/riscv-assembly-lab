// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { build, execute } from "../tools/course-runner.js";
import { linkedInstruction, resolveBreakpoints } from "../site/course/debugging.js";
import { registerIndex } from "../site/course/model.js";
import { bits, destinations, exerciseDestinations, lesson, withInputs, divisionOracle, repaired, starter, wrongCases } from "./fixtures/division-cases.js";

async function observe(source, a, b, registers = destinations) {
  const built = await build(withInputs(source, a, b), lesson);
  assert.equal(built.program, withInputs(source, a, b));
  const line = built.program.split("\n").findIndex(text => /^divu? t2,t0,t1$/.test(text.trim())) + 1;
  const [entry] = resolveBreakpoints(built, {lines: [line]});
  // The RV64 build does not execute the visible .else branch or assembler
  // directives. Compare all actual linked DIV/REM instructions with the
  // native branch, not source lines that aren't machine instructions.
  const body=built.program.slice(built.program.indexOf("_start:"),built.program.indexOf("inspect_result:"));
  const native=body.replace(/\.ifndef LAB_PICO2\n([\s\S]*?)(?:\n\.else\n[\s\S]*?)?\n\.endif/g,"$1");
  const instructions=native.split("\n").map(text=>text.trim()).filter(text=>/^(div|rem)(u|w|uw)?\s/.test(text));
  assert.equal(instructions.length,registers.length);
  const result = BigInt(linkedInstruction(built, "inspect_result").address);
  const {vm, output} = execute(built.elf, {debugEntry: entry});
  const read = reg => vm.read_register(registerIndex(reg));
  try {
    const actual = [];
    for (const [index, destination] of registers.entries()) {
      const pc = vm.read_pc();
      assert.equal(pc, entry + 4n * BigInt(index));
      const instruction = built.disassembly.find(row => BigInt(row.address) === pc);
      assert.equal(instruction.text.replace(/\s+/g," "),instructions[index]);
      assert.equal(read("t0"), bits(a));
      assert.equal(read("t1"), bits(b));
      vm.run_cycles(1);
      assert.equal(vm.read_pc(), pc + 4n);
      actual.push(read(destination));
      assert.equal(read("zero"), 0n);
    }
    assert.equal(vm.read_pc(), result);
    assert.deepEqual(registers.map(read), actual);
    assert.equal(read("t0"), bits(a));
    assert.equal(read("t1"), bits(b));
    let serial = output.replaceAll("\r", "");
    for (let i = 0; i < 1200 && !serial.includes("\n__COURSE_DONE__"); i++) {
      vm.run_cycles(100000);
      for (let byte; (byte = vm.get_output()) !== 0;) if (byte !== 13) serial += String.fromCharCode(byte);
    }
    assert.match(serial, /workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    return actual;
  } finally {
    vm.free();
  }
}

test("actual xv6 steps qualify all eight divide and remainder instructions including the ISA edge cases", async () => {
  for (const [a,b,...results] of lesson.workedCases.rows) {
    const actual = await observe(starter,a,b);
    assert.deepEqual(actual,results.map(bits), `specified vector ${a} / ${b}`);
    assert.deepEqual(actual,divisionOracle(a,b));
  }
});

test("repaired complete division exercise passes the five fresh cases and each planted opcode fails independently", async () => {
  for (const [a,b,...results] of lesson.chapterDrafts.exercise.cases) {
    const actual = await observe(repaired,a,b,exerciseDestinations);
    assert.deepEqual(actual,results.map(bits));
    assert.deepEqual(actual,divisionOracle(a,b,true));
  }
  for (const {source,input:[a,b],wrongIndex} of wrongCases) {
    const actual = await observe(source,a,b,exerciseDestinations);
    const expected = divisionOracle(a,b,true);
    assert.deepEqual(actual.flatMap((value,i)=>value===expected[i]?[]:[i]),[wrongIndex]);
  }
});

test("division evidence checks captured pairs, word interpretation and exceptional conditions", async () => {
  const {divisionPairs,divisionReading,divisionRelation,createDivisionTracker} = await import("../site/course/division-observation.js");
  const {registerReading} = await import("../site/course/number-readings.js");
  const hex = value => registerReading(value).hex;
  const pairs = divisionPairs.explore;
  const tracker = createDivisionTracker();
  const build = {}, registers = {t0:-7n,t1:3n,t2:-2n,t3:-1n,t4:0n,t5:0n,t6:0n,a1:0n,a2:0n,a3:0n};
  const inputs = [{name:"t0",value:hex(-7n)},{name:"t1",value:hex(3n)}];
  const step = (operation,destination,after) => ({operation,destination,inputs,after});
  assert.deepEqual(tracker(build,registers,pairs,step("div","t2",null)).values,{});
  // An actual captured unexpected value remains unexpected in the view.
  assert.deepEqual(tracker(build,registers,pairs,step("div","t2",hex(23n))).values,{t2:hex(23n)});
  assert.deepEqual(tracker(build,registers,pairs,step("remu","t3",hex(1n))).values,{t2:hex(23n)});
  assert.deepEqual(tracker(build,{...registers,t1:4n},pairs,null).values,{});
  assert.equal(tracker(build,registers,pairs,null,true).values.t2,hex(-2n));
  assert.deepEqual(tracker({},registers,pairs,null).values,{});
  assert.equal(tracker(null,null,pairs,null),null);
  assert.equal(divisionReading(pairs[3],-1n).decimal,"Unsigned low 32 bits: 4294967295");
  assert.match(divisionRelation(pairs[0],[-7n,3n],-2n,-1n),/relation balances/);
  assert.match(divisionRelation(pairs[0],[-7n,3n],-3n,-1n),/does not balance/);
  assert.match(divisionRelation(pairs[3],[7n,0x100000000n],-1n,7n),/Zero divisor/);
  assert.match(divisionRelation(pairs[2],[0x80000000n,-1n],0xffffffff80000000n,0n),/Signed minimum/);
});

test("division sources and generated lesson use complete editable programs and no Mermaid", async () => {
  const {readFile} = await import("node:fs/promises");
  const {exercise} = await import("./fixtures/division-cases.js");
  const html = await readFile(new URL("../site/lessons/divide-and-remainder/index.html",import.meta.url),"utf8");
  for(const source of [starter,exercise]) assert.match(source,/^\.option norvc\n\.text\n\.globl _start\n_start:[\s\S]+inspect_result:[\s\S]+ecall\n$/);
  assert.doesNotMatch(html+starter+exercise,/mermaid|RVLAB_STATE|lesson_code|reporter/i);
  assert.match(html,/<textarea id="source"[^>]*>/);
});
