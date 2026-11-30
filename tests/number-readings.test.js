// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { byteReading, negationStage, registerReading, hexConstructionFeedback, readPatternFeedback } from "../site/course/number-readings.js";
import { build, execute } from "../tools/course-runner.js";
import { linkedInstruction } from "../site/course/debugging.js";
const dir=new URL("../content/chapter-2/",import.meta.url);
const read=name=>readFile(new URL(name,dir),"utf8");
const lesson1=JSON.parse(await read("read-bits.json")), lesson2=JSON.parse(await read("one-pattern-two-readings.json"));
test("all 256 eight-bit patterns have precise weights, notations and complement/add-one stages",()=>{
  for(let value=0;value<256;value++){
    const r=byteReading(value);
    assert.equal(parseInt(r.binary,2),value);
    assert.equal(parseInt(r.hex,16),value);
    assert.equal(r.weights.reduce((a,b)=>a+b,0),value);
    assert.equal(r.signedWeights.reduce((a,b)=>a+b,0),value<128?value:value-256);
    assert.equal(negationStage(value,0).unsigned,value);
    assert.equal(negationStage(value,1).unsigned,255-value);
    const end=negationStage(value,2);
    assert.equal(end.unsigned,(256-value)%256);
    assert.equal(end.discardedCarry,value===0?1:0);
    assert.equal(end.addition.reduce((sum,b)=>sum+(b.result<<b.bit),0),end.unsigned);
  }
  assert.match(hexConstructionFeedback(0x83),/Left group/);
  assert.match(hexConstructionFeedback(0x91),/Right group/);
  assert.match(hexConstructionFeedback(0x93),/Correct/);
  assert.match(readPatternFeedback("66","102"),/right group.*64 \+ 32/i);
  assert.match(readPatternFeedback("0x65","101"),/Correct/);
});
test("exact RV64 signed and unsigned readings use all bits, never JS Number",()=>{
  for(const [value,signed,unsigned] of [
    ["0x0","0","0"],["0x00000000000000fb","251","251"],
    ["0xfffffffffffffffb","-5","18446744073709551611"],
    ["0x8000000000000000","-9223372036854775808","9223372036854775808"],
    ["0x7fffffffffffffff","9223372036854775807","9223372036854775807"],
    ["0xffffffffffffffff","-1","18446744073709551615"]
  ]) {
    const r=registerReading(value);
    assert.equal(r.signed,signed);assert.equal(r.unsigned,unsigned);
    assert.equal(r.hex,"0x"+BigInt(value).toString(16).padStart(16,"0"));
  }
  assert.equal(registerReading("0xfb").low.hex,registerReading("-5").low.hex);
});
async function observed(lesson,source, expected, checkDisassembly=false){
  const built=await build(source,lesson);
  assert.equal(built.program,source);
  assert.doesNotMatch(built.program,/RVLAB_STATE|lesson_code|reporter/);
  if(checkDisassembly)assert.ok(built.disassembly.some(i=>/xori\s+t1,t0,-1/.test(i.text)),JSON.stringify(built.disassembly));
  const checkpoint=linkedInstruction(built,"inspect_result");assert.ok(checkpoint);
  const {vm,output}=execute(built.elf,{debugEntry:BigInt(checkpoint.address)});
  try{
    assert.equal(vm.read_pc(),BigInt(checkpoint.address));
    const actual=Object.fromEntries(Object.keys(expected).map(reg=>[reg,vm.read_register({t0:5,t1:6,t2:7}[reg])]));
    for(const [reg,value] of Object.entries(expected))assert.equal(actual[reg],BigInt.asUintN(64,BigInt(value)),reg);
    let serial=output.replaceAll("\r","");
    for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){
      vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);
    }
    assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    return built;
  }finally{vm.free();}
}
test("2.1 actual GNU notation equivalence, cross-byte result and fresh exercise inputs",async()=>{
  const starter=await read("read-bits.s");
  const encodings=[];
  for(const immediate of ["0x2a","42","0b00101010"]){
    const built=await observed(lesson1,starter.replace("0x2a",immediate),{t0:42,t2:58});
    encodings.push(built.disassembly[0].bytes);
  }
  assert.ok(encodings.every(bytes=>typeof bytes==="string" && bytes.length>0));
  assert.equal(new Set(encodings).size,1);
  for(const [initial,result] of [["0x3b",75],["0xff",271]])await observed(lesson1,starter.replace("0x2a",initial),{t0:initial,t2:result});
  const wrong=await read("read-bits-exercise.s");
  await observed(lesson1,wrong,{t0:0x2f,t2:0x39});
  for(const [initial,result] of lesson1.chapterDrafts.exercise.cases){
    await observed(lesson1,wrong.replace("0x2f",initial).replace("t0, 10","t0, 0x10"),{t0:initial,t2:result});
  }
  await observed(lesson1,wrong.replace("t0, 10","t0, 16"),{t0:0x2f,t2:0x3f});
});
test("2.2 actual XORI, 64-bit extremes, low-byte comparison and independent exercise cases",async()=>{
  const source=await read("one-pattern-two-readings.s");
  await observed(lesson2,source,{t0:5,t1:-6,t2:-5},true);
  for(const input of ["0","0x8000000000000000","-1"]){
    const n=BigInt(input);await observed(lesson2,source.replace("addi t0, x0, 5","li t0, "+input),{t0:n,t1:~n,t2:-n});
  }
  const comparison=await read("one-pattern-two-readings-comparison.s");
  await observed(lesson2,comparison,{t0:251,t2:251});
  await observed(lesson2,comparison.replace("0xfb","-5"),{t0:-5,t2:-5});
  const wrong=await read("one-pattern-two-readings-exercise.s");
  await observed(lesson2,wrong,{t0:5,t2:-6});
  for(const [input,result] of lesson2.chapterDrafts.exercise.cases){
    const fixed=wrong.replace("li t0, 5","li t0, "+input).replace("inspect_result:","    addi t2,t2,1\ninspect_result:");
    await observed(lesson2,fixed,{t0:input,t2:result});
  }
});

test("canonical and generated Chapter II materials use complete editable programs and no Mermaid",async()=>{
  for(const lesson of [lesson1,lesson2]){
    const raw=await read(lesson.id+".json");
    const source=await read(lesson.id+".s");
    const html=await readFile(new URL("../site/lessons/"+lesson.id+"/index.html",import.meta.url),"utf8");
    assert.doesNotMatch(raw+source+html,/mermaid/i);
    assert.match(source,/\.globl _start/);
    assert.match(source,/inspect_result:[\s\S]*ecall/);
    assert.match(html,/<textarea id="source"[^>]*>/);
    for(const draft of Object.values(lesson.chapterDrafts)) {
      const starter=await read(draft.sourceFile);
      assert.match(starter,/\.globl _start/);
      assert.match(starter,/inspect_result:[\s\S]*ecall/);
    }
  }
});
