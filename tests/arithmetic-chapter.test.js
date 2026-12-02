// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { build,execute } from "../tools/course-runner.js";
import { linkedInstruction,resolveBreakpoints } from "../site/course/debugging.js";
import { actualArithmeticStep, chapterStartLine, mathematicalAddition,overflowRoles,checkpointRegisters,compactArithmeticResult } from "../site/course/arithmetic-observation.js";
import { REGISTERS,registerIndex } from "../site/course/model.js";
const dir=new URL("../content/chapter-2/",import.meta.url),read=name=>readFile(new URL(name,dir),"utf8");
const addLesson=JSON.parse(await read("add-subtract.json")), carryLesson=JSON.parse(await read("carry-overflow.json"));
const addSource=await read("add-subtract.s"),carrySource=await read("carry-overflow.s");
const withInputs=(source,left,right)=>source.replace(/li t0, [^\n]+/,"li t0, "+left).replace(/li t1, [^\n]+/,"li t1, "+right);
const bits=value=>BigInt.asUintN(64,BigInt(value));
const actual=(vm,reg)=>vm.read_register(registerIndex(reg));
function snapshot(vm){return {registers:Object.fromEntries(REGISTERS.map((r,i)=>[r,vm.read_register(i)]))};}
function finish(vm,output){
  let serial=output.replaceAll("\r","");
  for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){
    vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);
  }
  assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
}
async function observe(lesson,source,expected, check=true){
  const built=await build(source,lesson);assert.equal(built.program,source);assert.doesNotMatch(built.program,/RVLAB_STATE|lesson_code|reporter/);
  const result=linkedInstruction(built,"inspect_result");assert.ok(result);
  const {vm,output}=execute(built.elf,{debugEntry:BigInt(result.address)});
  try{
    assert.equal(vm.read_pc(),BigInt(result.address));
    const observed=Object.fromEntries(Object.keys(expected).map(r=>[r,actual(vm,r)]));
    if(check)for(const [r,v] of Object.entries(expected))assert.equal(observed[r],bits(v),r);
    finish(vm,output);return observed;
  }finally{vm.free();}
}
test("2.3 actual linked initial boundary, before/after steps, read-before-write and x0",async()=>{
  for(const [source,targets] of [[addSource,[["t2",12],["t3",9],["t4",4],["zero",0]]],
    [addSource.replace("addi t3, t2, -3","addi t2, t2, -3"),[["t2",12],["t2",9]]]]){
    const built=await build(source,addLesson);
    const line=chapterStartLine(source,addLesson.chapterStartBreakpoint.instruction);
    const [address]=resolveBreakpoints(built,{lines:[line]});
    assert.equal(built.disassembly.find(i=>BigInt(i.address)===address).text.replace(/\s+/g," "),"add t2,t0,t1");
    const {vm,output}=execute(built.elf,{debugEntry:address});
    try{
      assert.equal(vm.read_pc(),address);
      assert.equal(actual(vm,"t0"),7n);assert.equal(actual(vm,"t1"),5n);
      for(const [reg,value] of targets){
        const before=snapshot(vm),pc=vm.read_pc(),instruction=built.disassembly.find(i=>BigInt(i.address)===pc);
        vm.run_cycles(1);
        const step=actualArithmeticStep(instruction,before,snapshot(vm));
        assert.equal(step.before,"0x"+bits(before.registers[reg]).toString(16).padStart(16,"0"));
        assert.equal(actual(vm,reg),bits(value));assert.equal(step.after,"0x"+bits(value).toString(16).padStart(16,"0"));
      }
      finish(vm,output);
    }finally{vm.free();}
  }
  assert.equal(chapterStartLine(addSource.replace("add t2, t0, t1","sub t2, t0, t1"),addLesson.chapterStartBreakpoint.instruction),null);
});
test("2.3 real wrap inputs, signed immediate diagnostics and boundary cases",async()=>{
  const bases=[["0xffffffffffffffff","1",0n,-3n,-4n],["0x7fffffffffffffff","1",0x8000000000000000n,0x7ffffffffffffffdn,0x7ffffffffffffffcn]];
  for(const [a,b,t2,t3,t4] of bases)await observe(addLesson,withInputs(addSource,a,b),{t0:a,t1:b,t2,t3,t4,zero:0});
  await assert.rejects(build(addSource.replace("t2, -3","t2, 2048"),addLesson),/illegal operands|immediate|out of range/i);
  for(const imm of [-2048,2047])await observe(addLesson,addSource.replace("t2, -3","t2, "+imm),{t0:7,t1:5,t2:12,t3:12+imm,t4:7+imm,zero:0});
  const wrong=await read("add-subtract-exercise.s");
  const observed=await observe(addLesson,wrong,{t0:7,t1:5,t2:15,zero:0});
  assert.notEqual(observed.t2,9n);
  for(const [a,b,result] of addLesson.chapterDrafts.exercise.cases)await observe(addLesson,withInputs(wrong.replace("t2, 3","t2, -3"),a,b),{t0:a,t1:b,t2:result,zero:0});
});
test("2.4 actual SLTU/SLT/XOR/AND steps identify intermediate and final values",async()=>{
  const built=await build(carrySource,carryLesson);const line=chapterStartLine(carrySource,carryLesson.chapterStartBreakpoint.instruction);
  const [address]=resolveBreakpoints(built,{lines:[line]});const {vm,output}=execute(built.elf,{debugEntry:address});
  try{
    assert.equal(vm.read_pc(),address);assert.equal(actual(vm,"t2"),0n);
    assert.match(overflowRoles(carrySource,built,address).t3,/not yet/);
    for(const [i,[reg,value]] of [["t3",1],["t4",1],["t5",0],["t6",0],["t4",1],["t5",0],["t4",0]].entries()){
      const pc=vm.read_pc(),before=snapshot(vm),ins=built.disassembly.find(row=>BigInt(row.address)===pc);
      vm.run_cycles(1);const step=actualArithmeticStep(ins,before,snapshot(vm));
      assert.equal(actual(vm,reg),bits(value));assert.ok(step.after);
      const role=overflowRoles(carrySource,built,vm.read_pc());
      if(i<6)assert.doesNotMatch(role.t4,/Signed-overflow indicator/);
      else assert.match(role.t4,/Signed-overflow indicator/);
    }
    assert.deepEqual(overflowRoles(carrySource.replace("and t4","or t4"),built,vm.read_pc()),{});
    finish(vm,output);
  }finally{vm.free();}
});
test("2.4 actual all worked and fresh cases, both single-fix failures, elapsed practice",async()=>{
  for(const [a,b,sum,carry,overflow] of carryLesson.workedCases.rows){
    const reference=mathematicalAddition(a,b);
    assert.equal(BigInt(reference.sum.hex),bits(sum));assert.equal(reference.carry,Number(carry));assert.equal(reference.overflow,Number(overflow));
    await observe(carryLesson,withInputs(carrySource,a,b),{t0:a,t1:b,t2:sum,t3:carry,t4:overflow,zero:0});
  }
  const wrong=await read("carry-overflow-exercise.s"),fixCarry=wrong.replace("sltu t3, t0, t2","sltu t3, t2, t0"),fixOverflow=wrong.replace("or t4, t4, t5","and t4, t4, t5");
  for(const source of [wrong,fixCarry,fixOverflow]){
    // (3,4) exposes the reversed comparison; (all ones,2) exposes OR.
    let fails=false;
    for(const [a,b,sum,carry,overflow] of carryLesson.chapterDrafts.exercise.cases.slice(0,2)){
      const actual=await observe(carryLesson,withInputs(source,a,b),{t0:a,t1:b,t2:sum,t3:carry,t4:overflow,zero:0},false);
      assert.equal(actual.t0,bits(a));assert.equal(actual.t1,bits(b));assert.equal(actual.t2,bits(sum));assert.equal(actual.zero,0n);
      fails ||= actual.t3!==bits(carry)||actual.t4!==bits(overflow);
    }
    assert.ok(fails,"wrong or only singly-fixed source must fail at least one fresh case");
  }
  const fixed=fixCarry.replace("or t4, t4, t5","and t4, t4, t5");
  for(const [a,b,sum,carry,overflow] of carryLesson.chapterDrafts.exercise.cases)await observe(carryLesson,withInputs(fixed,a,b),{t0:a,t1:b,t2:sum,t3:carry,t4:overflow,zero:0});
  const elapsed=await read("elapsed-ticks.s");
  for(const [a,b,result] of carryLesson.chapterDrafts.elapsed.cases)await observe(carryLesson,withInputs(elapsed,a,b),{t0:a,t1:b,t2:result,zero:0});
});
test("new lessons are complete editable source, no Mermaid",async()=>{
  for(const lesson of [addLesson,carryLesson]){
    const html=await readFile(new URL("../site/lessons/"+lesson.id+"/index.html",import.meta.url),"utf8");
    assert.doesNotMatch(html+await read(lesson.id+".json"),/mermaid/i);
    for(const file of [lesson.id+".s",...Object.values(lesson.chapterDrafts).map(d=>d.sourceFile)]){
      const source=await read(file);assert.match(source,/\.globl _start/);assert.match(source,/inspect_result:[\s\S]*ecall/);
    }
  }
});

test("compact arithmetic displays only actual current task destinations and distinguishes same-value and discarded writes",async()=>{
  const checks={
    "add-subtract":[["t2","t3","t4","zero"],["t2"]],
    "carry-overflow":[["t2","t3","t4"],["t2","t3","t4"]],
    "word-results":[["t2","t3","t4","t5"],["t2"]],
    "change-selected-bits":[["t1","t2","t3","t4","t6"],["t2"]],
    "shift-and-sign":[["t2","t3","t4","t5","t6"],["t2","t3"]],
    "compare-same-bits":[["t2","t3","t4","t5"],["t2","t3"]],
    "multiply-halves":[["t2","t3","t4","t5","t6"],["t2","t3","t4","t5","t6"]],
    "divide-and-remainder":[["t2","t3","t4","t5","t6","a1","a2","a3"],["t2","t3","t4","t5"]],
    "decimal-digit-counter":[["t0","t2"],["t0","t2"]],
  };
  for(const [id,[example,exercise]] of Object.entries(checks)){
    const lesson=JSON.parse(await read(id+".json"));
    assert.deepEqual(checkpointRegisters(lesson,"explore"),example);
    assert.deepEqual(checkpointRegisters(lesson,"exercise"),exercise);
  }
  assert.deepEqual(checkpointRegisters(carryLesson,"elapsed"),["t2"]);
  assert.equal(compactArithmeticResult(null),"");
  assert.equal(compactArithmeticResult({destination:"t2",before:"0x01",after:null}),"");
  assert.equal(compactArithmeticResult({destination:"t2",before:"0x01",after:"0x0c"}),"Actual t2 = 0x0c");
  assert.equal(compactArithmeticResult({destination:"t2",before:"0x0c",after:"0x0c"}),"Actual t2 = 0x0c (unchanged)");
  assert.equal(compactArithmeticResult({destination:"zero",before:"0x00",after:"0x00"}),"Write discarded: x0 remains 0x00.");
});
