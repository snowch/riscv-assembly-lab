// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {build,execute} from "../tools/course-runner.js";
import {linkedInstruction} from "../site/course/debugging.js";
import {registerIndex} from "../site/course/model.js";
import {alternative,broken,cases,lesson,reference,scaffold,signed,withInput} from "./fixtures/digit-counter-cases.js";

async function atResult(source,input) {
  const program=withInput(source,input);
  const built=await build(program,lesson);
  assert.equal(built.program,program);
  const checkpoint=BigInt(linkedInstruction(built,"inspect_result").address);
  const {vm,output}=execute(built.elf,{debugEntry:checkpoint});
  try {
    const read=reg=>vm.read_register(registerIndex(reg));
    assert.equal(vm.read_pc(),checkpoint);
    assert.equal(read("t0"),BigInt(input));
    assert.equal(read("zero"),0n);
    const count=read("t2");
    let serial=output.replaceAll("\r","");
    for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){
      vm.run_cycles(100000);
      for(let c;(c=vm.get_output())!==0;) if(c!==13)serial+=String.fromCharCode(c);
    }
    assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    return count;
  }finally{vm.free();}
}

test("actual complete digit counter reaches inspect_result and preserves its full unsigned input for every specified case",async()=>{
  for(const [input,expected] of cases){
    assert.equal(BigInt(input).toString(10).length,Number(expected));
    assert.equal(await atResult(reference,input),BigInt(expected),input);
  }
});

test("actual branch visits for 100 reveal the three working-copy and counter pairs",async()=>{
  const built=await build(reference,lesson);
  const branch=BigInt(built.disassembly.find(row=>/^bne\s+t1,zero,/.test(row.text)).address);
  const loop=BigInt(linkedInstruction(built,"count_digits").address);
  const done=BigInt(linkedInstruction(built,"inspect_result").address);
  const {vm}=execute(built.elf,{debugEntry:branch});
  try{
    const read=reg=>vm.read_register(registerIndex(reg));
    for(const [i,[copy,count]] of [[10n,1n],[1n,2n],[0n,3n]].entries()){
      assert.equal(vm.read_pc(),branch);
      assert.deepEqual([read("t1"),read("t2")],[copy,count]);
      assert.equal(read("t0"),100n);
      vm.run_cycles(1);
      assert.equal(vm.read_pc(),i===2?done:loop);
      if(i<2)vm.run_cycles(2);
    }
    assert.equal(read("t2"),3n);
  }finally{vm.free();}
});

test("real alternative loop and boundary repair succeed, faulty unsigned-domain implementations fail",async()=>{
  for(const [input,expected] of cases.filter(([a])=>["0","10","0xffffffffffffffff"].includes(a))){
    assert.equal(await atResult(alternative,input),BigInt(expected));
    assert.equal(await atResult(broken.replace("    beq t1,x0,inspect_result\n",""),input),BigInt(expected));
  }
  const zero=await atResult(broken,"0");
  assert.equal(zero,0n);
  const high=await atResult(signed,"0xffffffffffffffff");
  assert.notEqual(high,20n);
  console.log("Actual faulty counts: precheck zero = "+zero+"; signed division at UINT64_MAX = "+high);
});

test("canonical scaffold, reference and exercise remain visible complete programs, without a solution in the starter",async()=>{
  assert.match(scaffold,/# Write your algorithm here\./);
  assert.doesNotMatch(scaffold,/\b(?:divu|bne)\b/);
  const html=await readFile(new URL("../site/lessons/decimal-digit-counter/index.html",import.meta.url),"utf8");
  assert.doesNotMatch(html+scaffold+reference+broken,/mermaid|RVLAB_STATE|lesson_code|reporter/i);
  for(const source of [scaffold,reference,broken])assert.match(source,/^\.option norvc\n\.text\n\.globl _start\n_start:[\s\S]+inspect_result:[\s\S]+ecall\n$/);
  assert.match(html,/<textarea id="source"[^>]*>/);
});
