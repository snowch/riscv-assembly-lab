// Copyright © 2026 Christopher Snow
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { build, execute } from '../tools/course-runner.js';
import { linkedInstruction, resolveBreakpoints } from '../site/course/debugging.js';
import { actualArithmeticStep, chapterStartLine, derivedBitEvidence, wordGroups } from '../site/course/arithmetic-observation.js';
import { REGISTERS, registerIndex } from '../site/course/model.js';
const dir=new URL('../content/chapter-2/',import.meta.url), read=name=>readFile(new URL(name,dir),'utf8');
const ids=['word-results','change-selected-bits','shift-and-sign','compare-same-bits'];
const data=Object.fromEntries(await Promise.all(ids.map(async id=>[id,{lesson:JSON.parse(await read(id+'.json')),source:await read(id+'.s'),exercise:await read(id+'-exercise.s')}])));
const bits=value=>BigInt.asUintN(64,BigInt(value));
const hex=value=>'0x'+bits(value).toString(16).padStart(16,'0');
const inputs=(source,a,b)=>source.replace(/li t0, [^\n]+/,'li t0, '+a).replace(/li t1, [^\n]+/,b===undefined?'li t1, 0':'li t1, '+b);
const snapshot=vm=>({registers:Object.fromEntries(REGISTERS.map((r,i)=>[r,vm.read_register(i)]))});
function finish(vm,output){let serial=output.replaceAll('\r','');for(let i=0;i<1200&&!serial.includes('\n__COURSE_DONE__');i++){vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);}assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);}
async function verify(lesson,source,expected,{wrong=false}={}){
  const built=await build(source,lesson);assert.equal(built.program,source);
  const result=linkedInstruction(built,'inspect_result');assert.ok(result);
  const {vm,output}=execute(built.elf,{debugEntry:BigInt(result.address)});
  try{
    assert.equal(vm.read_pc(),BigInt(result.address));let mismatch=false;
    for(const [reg,value] of Object.entries(expected)){
      const observed=vm.read_register(registerIndex(reg));
      if(wrong&&reg!=='t0'&&reg!=='t1'&&reg!=='zero')mismatch ||= observed!==bits(value);
      else assert.equal(observed,bits(value),`${lesson.id}: ${reg}`);
    }
    finish(vm,output);return mismatch;
  }finally{vm.free();}
}
async function actualSteps(id,expected){
  const {lesson,source}=data[id],built=await build(source,lesson);assert.equal(built.program,source);
  const line=chapterStartLine(source,lesson.chapterStartBreakpoint.instruction);assert.ok(line);
  const [address]=resolveBreakpoints(built,{lines:[line]});const end=linkedInstruction(built,'inspect_result');
  const {vm,output}=execute(built.elf,{debugEntry:address});
  try{
    for(const [operation,reg,value] of expected){
      const pc=vm.read_pc(),ins=built.disassembly.find(i=>BigInt(i.address)===pc),before=snapshot(vm);
      // LI is an actual instruction in the mask case, but is not a mask operation.
      vm.run_cycles(1);const after=snapshot(vm);
      assert.equal(after.registers[reg],bits(value));
      if(operation==='li')continue;
      const pending=actualArithmeticStep(ins,before),step=actualArithmeticStep(ins,before,after);
      assert.equal(step.operation,operation);assert.equal(step.after,hex(value));
      assert.equal(step.before,hex(before.registers[reg]));assert.equal(pending.after,null);
      assert.equal(derivedBitEvidence(lesson.arithmeticMode,pending).complete,false);
      assert.equal(derivedBitEvidence(lesson.arithmeticMode,step).complete,true);
    }
    assert.equal(vm.read_pc(),BigInt(end.address));finish(vm,output);
  }finally{vm.free();}
}
test('2.5 exact genuine W steps and all specified high-word cases; correct and wrong independent source',async()=>{
  const {lesson,source,exercise}=data['word-results'];
  await actualSteps('word-results',[['addw','t2','0xffffffff80000000'],['add','t3','0x80000000'],['subw','t4','0x7ffffffe'],['addiw','t5','0x7fffffff']]);
  assert.deepEqual(wordGroups('0xffffffff80000000'),{high:'ffffffff',low:'80000000',sign:'1'});
  for(const [a,b,t2,t3,t4,t5] of lesson.workedCases.rows)await verify(lesson,inputs(source,a,b),{t0:a,t1:b,t2,t3,t4,t5,zero:0});
  const fixed=exercise.replace('add t2','addw t2');
  for(const [a,b,t2] of lesson.chapterDrafts.exercise.cases)await verify(lesson,inputs(fixed,a,b),{t0:a,t1:b,t2,zero:0});
  for(const [a,b,t2] of [lesson.chapterDrafts.exercise.cases[0],lesson.chapterDrafts.exercise.cases[2]])assert.ok(await verify(lesson,inputs(exercise,a,b),{t0:a,t1:b,t2,zero:0},{wrong:true}));
  await assert.rejects(build(source.replace('t2, -1','t2, 2048'),lesson),/illegal operands|immediate|out of range|improper shift amount/i);
});
test('2.6 actual mask steps, high bits, both register forms and all single remaining defects',async()=>{
  const {lesson,source,exercise}=data['change-selected-bits'];
  await actualSteps('change-selected-bits',[['andi','t1','0x20'],['ori','t2','0xb5'],['andi','t3','0x95'],['xori','t4','0x91'],['li','t5','0x20'],['and','t6','0x20']]);
  const registers=source.replace('ori t2, t0, 0x01','li t5, 1\n    or t2, t0, t5').replace('xori t4, t3, 0x04','li t5, 4\n    xor t4, t3, t5');
  for(const [a,t1,t2,t3,t4,t6] of lesson.workedCases.rows)for(const code of [source,registers])await verify(lesson,inputs(code,a),{t0:a,t1,t2,t3,t4,t6,zero:0});
  const set=code=>code.replace('xori t2, t0, 1','ori t2, t0, 1'),clear=code=>code.replace('andi t2, t2, 0xdf','andi t2, t2, -33'),toggle=code=>code.replace('ori t2, t2, 4','xori t2, t2, 4');
  const fixed=toggle(clear(set(exercise))),cases=lesson.chapterDrafts.exercise.cases;
  for(const [a,t2] of cases)await verify(lesson,inputs(fixed,a),{t0:a,t2,zero:0});
  for(const code of [exercise,toggle(clear(exercise)),toggle(set(exercise)),clear(set(exercise))]){
    let fails=false;for(const [a,t2] of [cases[2],cases[4],cases[6]])fails ||= await verify(lesson,inputs(code,a),{t0:a,t2,zero:0},{wrong:true});assert.ok(fails);
  }
  const model=derivedBitEvidence('mask',{operation:'andi',instruction:'andi t3,t2,-33',immediate:'-33',inputs:[{value:'0x12345678000000b5'},{value:'-33'}],after:'0x1234567800000095'});
  assert.equal(model.rows[1].hex,'0xffffffffffffffdf');assert.equal(model.rows[1].bits,'11011111');assert.equal(model.rows[2].hex,'0x1234567800000095');
});
test('2.7 real shift steps, count edges, immediate error and independent directions',async()=>{
  const {lesson,source,exercise}=data['shift-and-sign'];
  await actualSteps('shift-and-sign',[['sll','t2','-32'],['srl','t3','0x3ffffffffffffffe'],['sra','t4','-2'],['srli','t5','0x3ffffffffffffffe'],['srai','t6','-2']]);
  for(const [a,b,t2,t3,t4] of lesson.workedCases.rows)await verify(lesson,inputs(source,a,b),{t0:a,t1:b,t2,t3,t4,t5:bits(a)>>2n,t6:BigInt.asIntN(64,bits(a))>>2n,zero:0});
  for(const count of [0,2,63])await verify(lesson,source.replace('sll t2, t0, t1','slli t2, t0, '+count),{t0:-8,t1:2,t2:bits(-8)<<BigInt(count),zero:0});
  await assert.rejects(build(source.replace('sll t2, t0, t1','slli t2, t0, 64'),lesson),/illegal operands|immediate|out of range|improper shift amount/i);
  const left=code=>code.replace('sra t2','srl t2'),right=code=>code.replace('srl t3','sra t3'),fixed=right(left(exercise));
  for(const [a,b,t2,t3] of lesson.chapterDrafts.exercise.cases)await verify(lesson,inputs(fixed,a,b),{t0:a,t1:b,t2,t3,zero:0});
  const [a,b,t2,t3]=lesson.chapterDrafts.exercise.cases[0];for(const code of [exercise,left(exercise),right(exercise)])assert.ok(await verify(lesson,inputs(code,a,b),{t0:a,t1:b,t2,t3,zero:0},{wrong:true}));
  const model=derivedBitEvidence('shift',{instruction:'sra t4,t0,t1',operation:'sra',inputs:[{value:hex(-8)},{value:hex(65)}],after:hex(-4)});assert.equal(model.count,1);assert.equal(model.fill,'1');assert.equal(model.discarded,'0');
});
test('2.8 real comparison steps, signed/unsigned immediate and every discriminating case',async()=>{
  const {lesson,source,exercise}=data['compare-same-bits'];
  await actualSteps('compare-same-bits',[['slt','t2',1],['sltu','t3',0],['slti','t4',1],['sltiu','t5',0]]);
  for(const [a,b,t2,t3,t4,t5] of lesson.workedCases.rows)await verify(lesson,inputs(source,a,b),{t0:a,t1:b,t2,t3,t4,t5,zero:0});
  for(const [a,t5] of [[0,1],[1,0],[-1,0]])await verify(lesson,inputs(source.replace('sltiu t5, t0, -1','sltiu t5, t0, 1'),a,1),{t0:a,t1:1,t5,zero:0});
  const fixed=exercise.replace('sltu t2','slt t2').replace('slt t3','sltu t3');
  for(const [a,b,t2,t3] of lesson.chapterDrafts.exercise.cases)await verify(lesson,inputs(fixed,a,b),{t0:a,t1:b,t2,t3,zero:0});
  for(const [a,b,t2,t3] of lesson.chapterDrafts.exercise.cases.slice(0,2))assert.ok(await verify(lesson,inputs(exercise,a,b),{t0:a,t1:b,t2,t3,zero:0},{wrong:true}));
  const model=derivedBitEvidence('compare',{instruction:'sltiu t5,t0,-1',operation:'sltiu',immediate:'-1',inputs:[{value:hex(-1)},{value:'-1'}],after:hex(0)});assert.equal(model.rows[1].value.unsigned,'18446744073709551615');assert.equal(model.rows[1].value.signed,'-1');assert.equal(model.reading,'Unsigned');
});
test('canonical 2.5–2.8 pages have complete expanded source and no Mermaid',async()=>{for(const {lesson,source,exercise} of Object.values(data)){const html=await readFile(new URL('../site/lessons/'+lesson.id+'/index.html',import.meta.url),'utf8');assert.doesNotMatch(html+source+exercise,/mermaid|RVLAB_STATE|lesson_code|reporter/i);for(const code of [source,exercise])assert.match(code,/^\.option norvc\n\.text\n\.globl _start\n_start:[\s\S]+inspect_result:[\s\S]+ecall\n$/);assert.match(html,/Focus on instructions/);}});
