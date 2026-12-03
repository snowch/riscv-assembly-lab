// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";import {test} from "node:test";import {build,execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {observedBytes} from "../site/course/debugging.js";
import {src,regs,sym,memory,bytes,observe} from "./fixtures/chapter11-runtime.js";
function finishGuest(vm, initialOutput) {
 const marker = "__COURSE_DONE__";
 let output = initialOutput;
 for (let i = 0; i < 1200 && output.split(marker).length < 3; i++) {
  vm.run_cycles(100000);
  for (let c; (c = vm.get_output()) !== 0;) output += String.fromCharCode(c);
 }
 assert.ok(output.split(marker).length >= 3);
 assert.doesNotMatch(output, /usertrap\(\)/);
 return output;
}
async function capture(s,label,fn){
 const b=await build(s,{kind:"program",language:"asm"});assert.equal(b.program,s);const r=execute(b.elf,{debugEntry:sym(b,label)});assert.ok(r.paused);
 try{fn(r.vm,b,r.output);return finishGuest(r.vm,r.output);}finally{r.vm.free();}
}
test("11.1 repaired user source and 11.2 actual entry stack/marker; no privileged trace claim",async()=>{
 await observe(await src("privilege-csr-repair"),"inspect_result",vm=>regs(vm,{t2:23}));
 const p=await src("elf-load-stack");
 await observe(p,"_start",(vm,b)=>{assert.equal(vm.read_pc(),sym(b,"_start"));const sp=vm.read_register(2);assert.equal(sp%16n,0n);for(let i=0;i<20&&vm.read_pc()!==sym(b,"inspect_result");i++)vm.run_cycles(1);assert.equal(vm.read_pc(),sym(b,"inspect_result"));regs(vm,{s0:sp,s3:0,t2:"0x1122334455667788"});memory(vm,sym(b,"marker"),bytes("0x1122334455667788"));});
});
test("11.3 genuine user ecall return and actual terminal bytes, not kernel path",async()=>{
 const p=await src("ecall-write");await capture(p,"inspect_result",(vm,b,out)=>{regs(vm,{s0:3});memory(vm,sym(b,"msg"),[72,105,10]);/* stdout may be drained only after completion; actual output checked separately */});
 const b=await build(p,{kind:"program",language:"asm"}),done=execute(b.elf);assert.match(done.output,/Hi\r?\n/);
});
// Trace actual linked user instructions individually, stopping before the first
// ecall. Record each store from the decoded word and genuine pre-Step operands,
// then read back the written bytes after executing that instruction.
function traceToService(vm, built) {
 const image = readElf(built.elf);
 const pcs = [];
 const stores = [];
 for (let steps = 0; steps < 500; steps++) {
  const pc = vm.read_pc();
  assert.ok(built.text.some(region => pc >= BigInt(region.start) && pc < BigInt(region.end)));
  pcs.push(pc);
  const word = image.view.getUint32(image.offset(Number(pc)), true);
  if (word === 0x00000073) {
   return {pcs, stores, pc, service: vm.read_register(17), a0: vm.read_register(10),
     a1: vm.read_register(11), a2: vm.read_register(12)};
  }
  if ((word & 0x7f) === 0x23) {
   const funct3 = (word >>> 12) & 7;
   assert.ok(funct3 <= 3, "expected a valid integer store");
   const width = 1 << funct3;
   const rs1 = (word >>> 15) & 31, rs2 = (word >>> 20) & 31;
   const immediate = BigInt.asIntN(12, BigInt(((word >>> 25) << 5) | ((word >>> 7) & 31)));
   const address = BigInt.asUintN(64, vm.read_register(rs1) + immediate);
   const expected = bytes(vm.read_register(rs2)).slice(0, width);
   vm.run_cycles(1);
   const actual = observedBytes(vm,address,width);
   assert.deepEqual(actual,expected);
   stores.push({pc, address, width, bytes: actual});
  } else {
   vm.run_cycles(1);
  }
 }
 assert.fail("linked user trace did not reach a service within 500 instructions");
}

function seek(vm, address) {
 for (let chunks = 0; chunks < 50; chunks++) {
  if (vm.run_until_breakpoints(new BigUint64Array([address]), 100000)) {
   assert.equal(vm.read_pc(), address);
   return;
  }
 }
 assert.fail("actual user checkpoint did not resume within the trace budget");
}

function resumeAtResult(vm,built,writePC) {
 const returned = writePC+4n;
 seek(vm,returned);
 const image = readElf(built.elf);
 // The canonical user return instruction is mv s0,a0 (ADDI s0,a0,0).
 assert.equal(image.view.getUint32(image.offset(Number(returned)),true),0x00050413);
 vm.run_cycles(1);
 assert.equal(vm.read_pc(),sym(built,"inspect_result"));
}

const hex = n => "0x" + n.toString(16);
const input = (source, raw) => source.replace('input: .ascii "aZ09!\\n"', 'input: .ascii "' + raw + '"');
const outputRecord = (vm, built, count, expected) => {
 const returnedCount = Number(vm.read_register(8));
 const actualBytes = observedBytes(vm,sym(built,"output"),expected.length);
 assert.equal(returnedCount,count);
 assert.deepEqual(actualBytes,expected);
 return {returnedCount,actualBytes};
};

test("11.9 actual printable output, fresh cases and wrong-bound repair count/bytes", async () => {
 const starter = await src("ascii-uppercase-reference");
 for (const [raw, expected] of [["aZ09!\\n","AZ09!\n"],["abc","ABC"],["XYZ","XYZ"],["z{a@","Z{A@"],["",""]]) {
  const source = input(starter, raw);
  const output = await capture(source, "inspect_result", (vm,built) => {
   outputRecord(vm,built,expected.length,[...Buffer.from(expected)]);
  });
  assert.ok(output.includes("workbench; echo __COURSE_DONE__\n" + expected + "__COURSE_DONE__"));
 }
 const wrong = input(await src("ascii-uppercase-wrong"), "z{a@");
 let brokenRecord, repairedRecord;
 const brokenOutput = await capture(wrong, "inspect_result", (vm,built) => {
  brokenRecord=outputRecord(vm,built,4,[0x5a,0x5b,0x41,0x40]);
 });
 assert.ok(brokenOutput.includes("workbench; echo __COURSE_DONE__\nZ[A@__COURSE_DONE__"));
 const repaired = wrong.replace("li t6,123", "li t6,122");
 const repairedOutput = await capture(repaired, "inspect_result", (vm,built) => {
  repairedRecord=outputRecord(vm,built,4,[0x5a,0x7b,0x41,0x40]);
 });
 assert.ok(repairedOutput.includes("workbench; echo __COURSE_DONE__\nZ{A@__COURSE_DONE__"));
 console.log("UPPER_BOUND", JSON.stringify({wrong:brokenRecord,repaired:repairedRecord,actualPrintableOutput:true}));
});

test("11.9 unchanged TODO starter returns six with zero output bytes and no conversion stores", async () => {
 const source = await src("ascii-uppercase");
 const built = await build(source,{kind:"program",language:"asm"});
 assert.equal(built.program,source);
 const run = execute(built.elf,{debugEntry:sym(built,"_start")});
 assert.ok(run.paused);
 try {
  const vm = run.vm;
  const read = traceToService(vm,built);
  assert.equal(read.service,16n);
  assert.equal(read.a0,1n);
  assert.equal(read.a1,sym(built,"output"));
  assert.equal(read.a2,6n);
  assert.deepEqual(read.stores,[]);
  resumeAtResult(vm,built,read.pc);
  const record=outputRecord(vm,built,6,Array(6).fill(0));
  console.log("TODO_STARTER", JSON.stringify({writePC:hex(read.pc), checkpoint:hex(vm.read_pc()),
   ...record,conversionStores:read.stores.length,rawTerminalVerified:false}));
  // The runtime's output API reserves zero as its no-byte sentinel, so these
  // observed memory bytes and returned count establish the result, not stdout.
 } finally {
  run.vm.free();
 }
});

test("11.9 length32 stores exactly the 32 linked bytes and length33 takes actual no-write exit", async () => {
 const starter = await src("ascii-uppercase-reference");
 const source = input(starter, "a".repeat(32));
 const built = await build(source,{kind:"program",language:"asm"});
 assert.equal(built.program,source);
 const run = execute(built.elf,{debugEntry:sym(built,"_start")});
 assert.ok(run.paused);
 try {
  const vm = run.vm;
  const trace = traceToService(vm,built);
  const output = sym(built,"output");
  assert.ok(trace.pcs.includes(sym(built,"write_result")));
  assert.equal(trace.service,16n);
  assert.equal(trace.a0,1n);
  assert.equal(trace.a1,output);
  assert.equal(trace.a2,32n);
  assert.deepEqual(trace.stores.map(({address,width,bytes})=>({address,width,bytes})),
   Array.from({length:32},(_,index)=>({address:output+BigInt(index),width:1,bytes:[65]})));
  resumeAtResult(vm,built,trace.pc);
  const record=outputRecord(vm,built,32,Array(32).fill(65));
  const exitTrace=traceToService(vm,built);
  assert.equal(exitTrace.service,2n);
  assert.equal(exitTrace.a0,0n);
  assert.deepEqual(exitTrace.stores,[]);
  const stdout = finishGuest(vm,run.output);
  assert.ok(stdout.includes("workbench; echo __COURSE_DONE__\n" + "A".repeat(32) + "__COURSE_DONE__"));
  console.log("LENGTH32", JSON.stringify({output:hex(output),writePC:hex(trace.pc),
   stores:trace.stores.map(store=>({...store,pc:hex(store.pc),address:hex(store.address)})),...record,
   exitPC:hex(exitTrace.pc),exitStoreCount:exitTrace.stores.length,completed:true}));
 } finally {
  run.vm.free();
 }
 const invalid = input(starter, "a".repeat(33));
 const rejected = await build(invalid,{kind:"program",language:"asm"});
 assert.equal(rejected.program,invalid);
 const fault = execute(rejected.elf,{debugEntry:sym(rejected,"_start")});
 assert.ok(fault.paused);
 try {
  const vm = fault.vm;
  const trace = traceToService(vm,rejected);
  const invalidPC = sym(rejected,"invalid");
  assert.ok(trace.pcs.includes(invalidPC));
  assert.ok(!trace.pcs.includes(sym(rejected,"write_result")));
  assert.ok(!trace.pcs.includes(sym(rejected,"inspect_result")));
  assert.deepEqual(trace.stores,[]);
  regs(vm,{t2:33,a7:2,a0:1});
  assert.equal(trace.service,2n);
  assert.equal(trace.a0,1n);
  memory(vm,sym(rejected,"output"),Array(32).fill(0));
  const completed = finishGuest(vm,fault.output);
  assert.ok(completed.includes("workbench; echo __COURSE_DONE__\n__COURSE_DONE__"));
  console.log("INVALID33", JSON.stringify({pcs:trace.pcs.map(hex),invalid:hex(invalidPC),
   writeResult:hex(sym(rejected,"write_result")),writeExecuted:false,stores:trace.stores.length,
   exitPC:hex(trace.pc),service:Number(trace.service),requestedExitStatus:Number(trace.a0),completed:true,
   observedProcessExitStatus:null}));
 } finally {
  fault.vm.free();
 }
});

test("11.9 actual raw NUL/ff memory and return count with terminal limitation", async () => {
 const source = (await src("ascii-uppercase-reference")).replace('input: .ascii "aZ09!\\n"','input: .byte 0,255');
 const built = await build(source,{kind:"program",language:"asm"});
 assert.equal(built.program,source);
 const run = execute(built.elf,{debugEntry:sym(built,"_start")});
 assert.ok(run.paused);
 try {
  const trace = traceToService(run.vm,built);
  const output = sym(built,"output");
  assert.equal(trace.service,16n);
  assert.equal(trace.a2,2n);
  assert.deepEqual(trace.stores.map(({address,width,bytes})=>({address,width,bytes})),
   [{address:output,width:1,bytes:[0]},{address:output+1n,width:1,bytes:[255]}]);
  resumeAtResult(run.vm,built,trace.pc);
  const record=outputRecord(run.vm,built,2,[0,255]);
  console.log("RAW_PAIR", JSON.stringify({...record,rawTerminalVerified:false}));
 } finally {
  run.vm.free();
 }
});
