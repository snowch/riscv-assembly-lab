import {rv64ActiveSourceLines} from "../site/course/source-target-lines.js";
// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {assets, build, execute, factories} from "../tools/course-runner.js";
import {observedBytes, resolveBreakpoints} from "../site/course/debugging.js";
import {readElf} from "../site/course/elf.js";
import {hash} from "./fixtures/chapter14-project.js";

const root = new URL("../content/chapter-14/", import.meta.url);
const file = name => readFile(new URL(name, root), "utf8");
const config = async id => JSON.parse(await file(id + ".json"));
const reference = await config("array-statistics");
const debugging = await config("debug-statistics");
const port = await config("port-statistics");
const before = 0x1122334455667788n;
const after = 0x7766554433221100n;
const hex = value => "0x" + value.toString(16);
const u64 = value => BigInt.asUintN(64, BigInt(value));
const words = values => values.flatMap(value => {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigUint64(0, u64(value), true);
  return [...bytes];
});
const address = (elf, name) => BigInt(elf.symbols.get(name).value);
const pcWord = (elf, pc) => elf.view.getUint32(elf.offset(Number(pc)), true);
const memory = (vm, start, expected) =>
  assert.deepEqual(observedBytes(vm, start, expected.length), expected);
const register = (vm, number) => vm.read_register(number);
const savedRegs = [8, 9, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27];

async function projectSource(project) {
  assert.deepEqual(project.files, project.exportFiles);
  return file(project.folder + "/" + project.entry);
}

function confirmExit(result) {
  const {vm} = result;
  let serial = result.output.replaceAll("\r", "");
  for (let i = 0; i < 1200 && !serial.includes("\n__COURSE_DONE__"); i++) {
    vm.run_cycles(100000);
    for (let c; (c = vm.get_output()) !== 0;) {
      if (c !== 13) serial += String.fromCharCode(c);
    }
  }
  assert.match(serial, /workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  assert.doesNotMatch(serial, /usertrap\(\)/);
}

function actualAddresses(vm, elf, callerReturn, bound) {
  const loads = [];
  const stores = [];
  const trace = [];
  while (vm.read_pc() !== callerReturn && trace.length < bound) {
    const pc = vm.read_pc();
    const word = pcWord(elf, pc);
    const opcode = word & 0x7f;
    const base = register(vm, (word >>> 15) & 31);
    const rs1 = (word >>> 15) & 31;
    if (opcode === 3 && rs1 === 10) {
      loads.push(base + BigInt(word >> 20));
    }
    if (opcode === 0x23 && rs1 === 12) {
      const imm = BigInt.asIntN(12, BigInt(((word >>> 25) << 5) | ((word >>> 7) & 31)));
      stores.push(base + imm);
    }
    trace.push({pc, ra:register(vm, 1)});
    vm.run_cycles(1);
  }
  return {loads, stores, trace};
}

async function guest(project, row, variant) {
  const source = await projectSource(project);
  const b = await build(source, {kind:"program", language:"asm"});
  assert.equal(b.program, source);
  const elf = readElf(b.elf);
  const lines = source.split("\n");
  const callLine = lines.findIndex(line => line.trim() === "jal ra,stats") + 1;
  const [call] = resolveBreakpoints(b, {lines:[callLine]});
  assert.ok(call);
  const result = execute(b.elf, {debugEntry:call});
  assert.ok(result.paused);
  const output = address(elf, "out");
  const base = address(elf, "values");
  const end = address(elf, "end_values");
  const inspect = address(elf, "inspect_result");
  const input = row.input.map(BigInt);
  const countFault = variant === "count" || variant === "combined";
  const returnFault = variant === "return" || variant === "combined";
  const expectedLoad = input.length ? [base, ...input.map((_, index) => base + 8n*BigInt(index))] : [];
  if (input.length && countFault) expectedLoad.push(end);
  let expectedOutput = row.expected.map(BigInt);
  if (countFault && input.length) {
    const [min,max,sum] = expectedOutput;
    expectedOutput = [min, max > after ? max : after, sum + after];
  }

  try {
    const vm = result.vm;
    const sp = register(vm, 2);
    const saved = savedRegs.map(index => register(vm,index));
    assert.equal(vm.read_pc(), call);
    assert.equal(pcWord(elf,call)&127, 0x6f, "actual linked JAL");
    assert.equal(end-base, 8n*BigInt(input.length));
    assert.equal(register(vm,10), input.length ? base : 0n);
    assert.equal(register(vm,11), BigInt(input.length));
    assert.equal(register(vm,12), output);
    const byteCount = input.length ? register(vm,5) : null;
    if (input.length) {
      assert.equal(byteCount, end-base);
      assert.equal(pcWord(elf,call-16n), 0x40a282b3, "actual SUB t0,t0,a0");
      assert.equal(pcWord(elf,call-12n), 0x0032d593, "actual SRLI a1,t0,3");
    }
    assert.equal(sp%16n, 0n);
    assert.equal(address(elf,"after"), end);
    memory(vm, address(elf,"before"), words([before,...input,after]));
    memory(vm, output-8n, words([before,0n,0n,0n,after]));
    const callerReturn = call+4n;
    vm.run_cycles(1);
    assert.equal(vm.read_pc(), address(elf,"stats"));
    assert.equal(register(vm,1), callerReturn);
    if (variant === "repaired") {
      vm.run_cycles(1);
      assert.equal(register(vm,2),sp-16n);
      vm.run_cycles(1);
      memory(vm,sp-8n,words([callerReturn]));
    }
    const actual = actualAddresses(vm,elf,callerReturn,returnFault ? 96 : 1200);
    assert.deepEqual(actual.loads,expectedLoad);
    assert.deepEqual(actual.stores.slice(0,3),[output,output+8n,output+16n]);
    assert.ok(actual.stores.every((value,index) => value === output + 8n*BigInt(index%3)));
    memory(vm,address(elf,"before"),words([before,...input,after]));
    memory(vm,output-8n,words([before,...expectedOutput,after]));
    const resultBytes = Uint8Array.from(observedBytes(vm,output,24));
    const resultView = new DataView(resultBytes.buffer);
    const actualResult = [0,8,16].map(offset => resultView.getBigInt64(offset,true).toString());
    assert.equal(register(vm,2),sp);
    assert.deepEqual(savedRegs.map(index => register(vm,index)),saved);
    if (returnFault) {
      assert.equal(actual.trace.length,96);
      assert.notEqual(vm.read_pc(),callerReturn);
      const repeated = address(elf,"write_result")+4n;
      assert.equal(register(vm,1),repeated);
      assert.ok(actual.trace.filter(entry => entry.pc===repeated && entry.ra===repeated).length>1);
      assert.ok(actual.stores.length>3);
      console.log(JSON.stringify({unit:"14.3", variant, case:row.id, readAddresses:actual.loads.map(hex), ra:hex(register(vm,1)), repeatedPC:hex(repeated), boundedInstructions:96, result:actualResult, source:hash(source), elf:hash(b.elf)}));
      return;
    }
    assert.equal(vm.read_pc(),callerReturn);
    assert.equal(register(vm,1),callerReturn);
    assert.equal(actual.stores.length,3);
    for (let i=0; vm.read_pc()!==inspect && i<8; i++) vm.run_cycles(1);
    assert.equal(vm.read_pc(),inspect);
    assert.deepEqual([8,9,18].map(index=>register(vm,index)),expectedOutput.map(u64));
    confirmExit(result);
    console.log(JSON.stringify({unit:variant==="reference"?"14.1":"14.3", variant, case:row.id, byteCount:byteCount?.toString()??null, count:input.length, readAddresses:actual.loads.map(hex), outputPointer:hex(output), callerReturn:hex(callerReturn), result:actualResult, source:hash(source), elf:hash(b.elf)}));
  } finally {
    result.vm.free();
  }
}

test("14.1 blank draft and eleven real guarded xv6 reference runs",async()=>{
  const blank = reference.projects.blank;
  assert.equal(blank.revealOnly,false);
  assert.equal(await projectSource(blank),"");
  for (const row of reference.caseTable) {
    assert.equal(reference.projects[row.id].revealOnly,true);
    await guest(reference.projects[row.id],row,"reference");
  }
});

test("14.3 ordinary corrected nested-call reference runs; historical fault projects are excluded",async()=>{
  assert.deepEqual(Object.keys(debugging.projects).sort(),["repaired-empty","repaired-negative","repaired-one","repaired-starter","repaired-wrap","scaffold"]);
  assert.equal(debugging.projects.scaffold.revealOnly,false);
  for(const row of debugging.caseTable){
    const project=debugging.projects["repaired-"+row.id];
    assert.equal(project.revealOnly,true);
    await guest(project,row,"repaired");
  }
});

async function assemblePort(source, script) {
  const log = [];
  const printer = value => log.push(value);
  const as = await factories.as({noInitialRun:true,print:printer,printErr:printer,wasmBinary:assets.as});
  as.FS.writeFile("lesson.s",source);
  assert.equal(as.callMain(["-march=rv64ima_zicsr_zifencei","-mabi=lp64","-mno-relax","-o","lesson.o","lesson.s"]),0,log.join("\n"));
  const ld = await factories.ld({noInitialRun:true,print:printer,printErr:printer,wasmBinary:assets.ld});
  ld.FS.writeFile("lesson.o",as.FS.readFile("lesson.o").slice());
  ld.FS.writeFile("lab.ld",script);
  assert.equal(ld.callMain(["--no-relax","-T","lab.ld","-o","lab.elf","lesson.o"]),0,log.join("\n"));
  return ld.FS.readFile("lab.elf").slice();
}

test("14.6 eleven complete visible ports build with pinned bare-metal GNU flags and exact shared routine",async()=>{
  const blank = port.projects.blank;
  assert.equal(await projectSource(blank),"");
  assert.equal(blank.revealOnly,false);
  for (const row of port.caseTable) {
    const p = port.projects[row.id];
    const source = await projectSource(p);
    const script = await file(p.folder+"/lab.ld");
    const original = await projectSource(reference.projects[row.id]);
    // The 14.1 source now includes explicit RV32 alternatives. Compare
    // the exact RV64-active routine, rather than the inactive board branch.
    const routine = text => rv64ActiveSourceLines(text.split("stats:\n")[1].split("putc:\n")[0]).filter(line=>line!=="").join("\n");
    assert.equal(routine(source),routine(original));
    assert.doesNotMatch(rv64ActiveSourceLines(source).join("\n"),/\becall\b/);
    assert.doesNotMatch(source,/RVLAB_STATE|__COURSE_(?:DONE|STATE)__|\.include|\.incbin/);
    const bytes = await assemblePort(source,script);
    const elf = readElf(bytes);
    assert.equal(elf.entry,0x80000000);
    assert.equal(elf.view.getUint32(48,true)&7,0);
    assert.equal(address(elf,"stack_top")%16n,0n);
    assert.equal(address(elf,"stack_top")-address(elf,"stack_bottom"),4096n);
    assert.equal(address(elf,"end_values")-address(elf,"values"),8n*BigInt(row.input.length));
    assert.equal(address(elf,"end_values"),address(elf,"after"));
    console.log(JSON.stringify({unit:"14.6",case:row.id,entry:hex(BigInt(elf.entry)),inspect:hex(address(elf,"inspect_result")),source:hash(source),linker:hash(script),elf:hash(bytes)}));
  }
});
