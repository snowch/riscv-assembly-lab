// Copyright © 2026 Christopher Snow
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { build, execute } from "../tools/course-runner.js";
import { observedBytes, resolveBreakpoints } from "../site/course/debugging.js";
import { callLines, programRegions } from "../site/course/program-structure.js";
const source = await readFile(new URL("../site/hello.s",import.meta.url),"utf8");
const lesson = {id:"program-structure",kind:"program",language:"asm"};
const drain = vm => {
  const bytes = [];
  for (let c; (c=vm.get_output())!==0;) bytes.push(c);
  return Buffer.from(bytes).toString("utf8").replaceAll("\r","");
};
function pause(vm, addresses) {
  for (let i=0;i<1200;i++)
    if (vm.run_until_breakpoints(new BigUint64Array(addresses),100000)) return;
  assert.fail("Actual machine did not reach requested breakpoint");
}
test("program structure uses approved unmodified full source and contiguous source regions",async()=>{
  assert.equal(createHash("sha1").update("blob "+Buffer.byteLength(source)+"\0"+source).digest("hex"),"f91de7c821d99c4f456d740ce538ddb673007f31");
  assert.equal(await readFile(new URL("../site/lessons/program-structure/lesson.s",import.meta.url),"utf8"),source);
  assert.deepEqual(callLines(source),[15,20]);
  const regions=programRegions(source);
  assert.deepEqual(regions.map(r=>[r.start,r.end]),[[1,6],[7,16],[17,21]]);
});
test("real ELF, compressed source mapping, memory bytes, write return and exit for all five prescribed cases",async()=>{
  for (const [message, explicit, output] of [
    ["Hello, RISC-V!",null,"Hello, RISC-V!\n"],
    ["Assembly works!",null,"Assembly works!\n"],
    ["Hi!",4,"Hi!\n"],
    ["Bye!",4,"Bye!"],
    ["Bye!",null,"Bye!\n"],
  ]) {
    const edited=source.replace("Hello, RISC-V!",message).replace("li a2, message_length","li a2, "+(explicit??"message_length"));
    const b=await build(edited,lesson);
    assert.equal(b.program,edited);
    assert.equal(b.entry,b.elfMetadata.entry);
    const [write,exit]=resolveBreakpoints(b,{lines:callLines(edited)});
    assert.equal(b.allInstructions.find(i=>BigInt(i.address)===write).text,"ecall");
    assert.equal(b.allInstructions.find(i=>BigInt(i.address)===exit).text,"ecall");
    assert.ok(b.allInstructions.some((i,index)=>i.address-b.allInstructions[index-1]?.address===2),"compressed instruction preserved");
    const {vm}=execute(b.elf,{debugEntry:b.entry});
    try {
      assert.equal(vm.read_pc(),BigInt(b.elfMetadata.entry));
      assert.ok(vm.read_register(2)>0n);
      pause(vm,[write]);
      assert.equal(vm.read_register(10),1n);
      assert.equal(vm.read_register(11),BigInt(b.messageAddress));
      assert.equal(vm.read_register(12),BigInt(Buffer.byteLength(output)));
      assert.equal(vm.read_register(17),16n);
      assert.deepEqual(observedBytes(vm,BigInt(b.messageAddress),b.messageLength),[...Buffer.from(message+"\n")]);
      drain(vm);
      vm.run_cycles(1);
      pause(vm,b.allInstructions.map(i=>BigInt(i.address)));
      assert.equal(vm.read_pc(),write+4n);
      assert.equal(vm.read_register(10),BigInt(Buffer.byteLength(output)));
      assert.equal(drain(vm),output);
      pause(vm,[exit]);
      assert.equal(vm.read_register(10),0n);
      assert.equal(vm.read_register(17),2n);
      vm.run_cycles(1);
      let terminal="";
      // A serial chunk may finish at the marker before its newline. Wait for
      // the complete actual line, then keep the original strict assertion.
      for(let i=0;i<1200 && !terminal.includes("__COURSE_DONE__\n");i++){
        vm.run_cycles(100000);
        terminal+=drain(vm);
      }
      assert.match(terminal,/^__COURSE_DONE__\n/);
    } finally {vm.free();}
  }
});

test("actual xv6 write with invalid descriptor returns an error; getpid is not a write",async()=>{
  for (const [edited,service,expected] of [
    [source.replace("li a0, 1","li a0, -1"),16n,"error"],
    [source.replace("li a7, 16","li a7, 11"),11n,"pid"],
  ]) {
    const b=await build(edited,lesson);
    const [first]=resolveBreakpoints(b,{lines:callLines(edited)});
    const {vm}=execute(b.elf,{debugEntry:b.entry});
    try {
      pause(vm,[first]);
      assert.equal(vm.read_register(17),service);
      assert.equal(vm.read_register(12),15n);
      assert.equal(vm.read_register(11),BigInt(b.messageAddress));
      if(expected==="error") assert.equal(BigInt.asIntN(64,vm.read_register(10)),-1n);
      drain(vm);
      vm.run_cycles(1);
      pause(vm,b.allInstructions.map(i=>BigInt(i.address)));
      assert.equal(vm.read_pc(),first+4n);
      const result=BigInt.asIntN(64,vm.read_register(10));
      if(expected==="error") assert.equal(result,-1n);
      else assert.ok(result>0n);
      assert.equal(drain(vm),"");
    } finally {vm.free();}
  }
});
