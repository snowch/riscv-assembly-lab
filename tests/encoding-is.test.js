// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build,execute} from "../tools/course-runner.js";
import {resolveBreakpoints,linkedInstruction} from "../site/course/debugging.js";
import {readElf} from "../site/course/elf.js";
import {REGISTERS} from "../site/course/model.js";
import {decodeIS,encodingSourceLine,linkedEncoding,mappedEncoding,decodedCalculation,createEncodingTracker} from "../site/course/encoding-observation.js";
import {starter,exercise,lesson,cases,wrong,variants,singleFaults,sourceFor,resultRegs} from "./fixtures/encoding-is-cases.js";
const snap=vm=>({registers:Object.fromEntries(REGISTERS.map((r,i)=>[r,vm.read_register(i)]))});
const u64=n=>BigInt.asUintN(64,BigInt(n));
async function actual(c,base=starter){
  const source=sourceFor(c,base),built=await build(source,lesson);
  assert.equal(built.program,source);
  const A=BigInt(readElf(built.elf).symbols.get("words").value);
  const [entry]=resolveBreakpoints(built,{lines:[encodingSourceLine(source,"i-s")]});
  const result=BigInt(linkedInstruction(built,"inspect_result").address);
  const {vm,output}=execute(built.elf,{debugEntry:entry});
  try{
    const tracker=createEncodingTracker("i-s",lesson.id);
    const view={context:lesson,build:built,badge:"Paused",stale:false,paused:true,busy:false};
    let previous=null;
    for(let i=0;i<=7;i++){
      const pc=vm.read_pc(),state=snap(vm);
      assert.equal(pc,entry+4n*BigInt(i));
      assert.equal(state.registers.t0,A+8n);
      assert.equal(state.registers.zero,0n);
      const o=tracker({...view,pc,state,pauseId:i+1,lastStep:previous===null?null:{from:previous,to:pc}});
      if(i<3){
        const [word,imm,operation]=[[c.immWord??0xff800313,c.imm??-8,"ADDI"],[c.ldWord,c.ld,"LD"],[c.sdWord,c.sd,"SD"]][i];
        const d=o.current.decoded;
        assert.equal(d.operation,operation);assert.equal(d.word,BigInt(word));
        assert.equal(d.immediate,BigInt(imm));
        assert.equal(d.fields.map(f=>f.bits).join(""),BigInt(word).toString(2).padStart(32,"0"));
        assert.deepEqual(d.fields.flatMap(f=>Array.from({length:f.width},(_,j)=>f.high-j)),Array.from({length:32},(_,j)=>31-j));
        assert.equal(d.immediateBits,BigInt.asUintN(12,BigInt(imm)).toString(2).padStart(12,"0"));
        assert.equal(decodedCalculation(d,state).value,i===0?u64(imm):A+8n+BigInt(imm));
        if(i===2){assert.equal(d.rd,null);assert.equal(d.rs2,"t2");}
      }
      if(i>=1)assert.equal(state.registers.t1,u64(c.imm??-8));
      if(i>=2)assert.equal(state.registers.t2,c.values[0]);
      if(i===3){assert.equal(o.last.decoded.operation,"SD");assert.equal(o.last.before.hex,o.last.after.hex);}
      if(i===7){assert.equal(pc,result);assert.deepEqual(resultRegs.map(r=>state.registers[r]),c.values);assert.equal(tracker({...view,pc,state,stale:true}),null);break;}
      previous=pc;vm.run_cycles(1);
    }
    let serial=output.replaceAll("\r","");for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);}
    assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  }finally{vm.free();}
}
test("actual xv6 immediate bounds, signed LD/SD cases and readbacks",async()=>{for(const c of [...cases,...variants])await actual(c);});
test("four independent repairs and incorrect starter plus individual offset faults",async()=>{
  for(const c of cases){await actual(c,exercise);await actual(wrong,exercise);assert.notDeepEqual(wrong.values,c.values);assert.ok(wrong.ldWord!==c.ldWord||wrong.sdWord!==c.sdWord);}
  for(const c of singleFaults){await actual(c,exercise);const target=cases[c.target];assert.equal(Number(c.ldWord!==target.ldWord)+Number(c.sdWord!==target.sdWord),1);assert.ok(c.ldWord!==target.ldWord||c.sdWord!==target.sdWord||c.values.some((v,i)=>v!==target.values[i]));}
});
test("bounded decoder rejects shifts, other widths, compressed and ambiguous source",()=>{
  const r={address:0x1000,sourceLine:1,text:"slli t1,x0,1"};
  for(const bytes of ["13 13 10 00","83 a3 82 ff","23 a4 72 00","01 00"])assert.equal(decodeIS(linkedEncoding({disassembly:[{...r,bytes}]},0x1000)),null);
  const row={...r,bytes:"23 bc 72 fe"};
  const d=mappedEncoding({disassembly:[row]},0x1000,"i-s").decoded;
  assert.equal(d.immediate,-8n);assert.equal(d.fields[0].bits,"1111111");assert.equal(d.fields[4].bits,"11000");
  assert.equal(mappedEncoding({disassembly:[row,{...row,address:0x1004}]},0x1000,"i-s").decoded,null);
});
test("complete canonical source and real assembler immediate overflow diagnostic",async()=>{
  const html=await readFile(new URL("../site/lessons/read-immediate-offsets/index.html",import.meta.url),"utf8");
  const data=JSON.parse(html.match(/<script type="application\/json" id="lesson-data">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.starter,starter);assert.equal(data.chapterDrafts.exercise.starter,exercise);assert.equal(data.kind,"program");
  assert.doesNotMatch(html,/mermaid/i);assert.equal([...html.matchAll(/id="debug"/g)].length,1);
  await assert.rejects(()=>build(sourceFor({...cases[0],imm:2048}),lesson),/illegal operands|2048/i);
});
