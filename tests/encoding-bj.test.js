// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build,execute} from "../tools/course-runner.js";
import {resolveBreakpoints,linkedInstruction} from "../site/course/debugging.js";
import {readElf} from "../site/course/elf.js";
import {REGISTERS} from "../site/course/model.js";
import {decodeBJ,encodingSourceLine,linkedEncoding,mappedEncoding,pcRelative,createEncodingTracker} from "../site/course/encoding-observation.js";
import {starter,exercise,comparison,lesson,worked,fresh,compare,faults,sourceFor,controlWords,expected} from "./fixtures/encoding-bj-cases.js";
const snap=vm=>({registers:Object.fromEntries(REGISTERS.map((r,i)=>[r,vm.read_register(i)]))});
const symbol=(b,name)=>BigInt(readElf(b.elf).symbols.get(name).value);
async function actual(c,base){
  const source=sourceFor(c,base),built=await build(source,lesson);
  assert.equal(built.program,source);
  const P=symbol(built,"loop"),result=symbol(built,"inspect_result");
  const [entry]=resolveBreakpoints(built,{lines:[encodingSourceLine(source,"b-j")]});
  assert.equal(entry,P+(c.comparison?8n:0n));
  for(const [offset,word,imm] of controlWords(c)){
    const d=mappedEncoding(built,P+BigInt(offset),"b-j").decoded;
    assert.equal(d.word,BigInt(word));assert.equal(d.immediate,BigInt(imm));
    assert.equal(d.fields.map(f=>f.bits).join(""),BigInt(word).toString(2).padStart(32,"0"));
    assert.deepEqual(d.fields.flatMap(f=>Array.from({length:f.width},(_,j)=>f.high-j)),Array.from({length:32},(_,j)=>31-j));
    assert.equal(d.immediateBits.at(-1),"0");assert.equal(pcRelative(d).target,P+BigInt(offset+imm));
  }
  const {vm,output}=execute(built.elf,{debugEntry:entry});
  try{
    const tracker=createEncodingTracker("b-j",lesson.id),view={context:lesson,build:built,badge:"Paused",stale:false,paused:true,busy:false};
    let previous=null,visits=[],done=false;
    for(let i=0;i<80;i++){
      const pc=vm.read_pc(),state=snap(vm);
      const o=tracker({...view,pc,state,pauseId:i+1,lastStep:previous?{from:previous.pc,to:pc}:null});
      if(previous?.decoded){
        const d=previous.decoded,calc=pcRelative(d),regs=previous.state.registers;
        const taken=d.operation==="BEQ"?regs[d.rs1]===regs[d.rs2]:regs[d.rs1]!==regs[d.rs2];
        assert.equal(pc,d.format==="J"||taken?calc.target:calc.fallthrough);
        assert.equal(o.last.decoded.word,d.word);assert.equal(o.last.next,pc);assert.equal(o.last.calculation.target,calc.target);
        if(d.format==="J"){assert.equal(state.registers[d.rd],d.rd==="zero"?0n:calc.link);assert.equal(BigInt(o.last.after.hex),state.registers[d.rd]);}
        else assert.deepEqual(state.registers,regs);
        visits.push([d.operation,Number(previous.pc-P),Number(pc-P)]);
      }
      if(pc===result){for(const [r,n] of Object.entries(expected(c,P)))assert.equal(state.registers[r],n,r);done=true;assert.equal(tracker({...view,pc,state,stale:true}),null);break;}
      previous={pc,state,decoded:o.current.decoded};vm.run_cycles(1);
    }
    assert.ok(done,"guest reached inspect_result");
    const expectedBranches=c.comparison?Array.from({length:c.n},(_,i)=>["BNE",8,i<c.n-1?0:12]):c.fault==="branch"?[["BNE",0,16]]:c.fault==="back"?[["BEQ",0,4]]:Array.from({length:c.n+1},(_,i)=>["BEQ",0,i<c.n?4:16]);
    assert.deepEqual(visits.filter(v=>v[0]!=="JAL"),expectedBranches);
    const jumps=visits.filter(v=>v[0]==="JAL");assert.deepEqual(jumps,c.comparison?[["JAL",12,20]]:[...Array.from({length:c.fault==="branch"?0:c.fault==="back"?1:c.n},()=>["JAL",12,c.fault==="back"?16:0]),["JAL",16,24]]);
    let serial=output.replaceAll("\r","");for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);}
    assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    console.log("Genuine xv6",c,"linked P",P.toString(16),"visits",visits);
  }finally{vm.free();}
}
test("actual PC-relative words, worked branches, JAL links and bottom-tested comparison",async()=>{for(const c of [...worked,...compare])await actual(c);});
test("four independent repairs and three isolated defects",async()=>{for(const c of fresh)await actual(c,exercise);for(const c of faults)await actual(c,exercise);});
test("B/J signed extremes, complete bit ranges and unsupported instructions",()=>{
  const evidence=w=>({word:BigInt(w),pc:0x1000n,bytes:Array(4).fill("00")});
  for(const [word,offset,width] of [[0x80000063,-4096,13],[0x7e000fe3,4094,13],[0x8000006f,-1048576,21],[0x7ffff06f,1048574,21]]){
    const d=decodeBJ(evidence(word));assert.equal(d.immediate,BigInt(offset));assert.equal(d.immediateBits.length,width);assert.equal(d.immediateBits.at(-1),"0");assert.deepEqual(d.fields.flatMap(f=>Array.from({length:f.width},(_,i)=>f.high-i)),Array.from({length:32},(_,i)=>31-i));
  }
  assert.equal(decodeBJ(evidence(0x00008067)),null);assert.equal(decodeBJ({...evidence(0x00000063),bytes:["01","00"]}),null);
  const d=decodeBJ(evidence(0x00000263));assert.equal(pcRelative(d).target,pcRelative(d).fallthrough);
  const row={address:0x1000,sourceLine:1,bytes:"63 88 02 00",text:"beq t0,x0,done"};
  assert.equal(mappedEncoding({disassembly:[row,{...row,address:0x1004}]},0x1000,"b-j").decoded,null);
});
test("actual equal candidate branch, unsupported JALR and assembler diagnostics",async()=>{
  const source=starter.replace("beq t0,x0,done","beq t0,x0,following\nfollowing:").replace("jal x0,loop","jalr x0,t2,0");
  const b=await build(source,lesson),P=symbol(b,"loop"),entry=resolveBreakpoints(b,{lines:[encodingSourceLine(source,"b-j")]})[0];
  const vm=execute(b.elf,{debugEntry:entry}).vm;try{const d=mappedEncoding(b,P,"b-j").decoded;assert.equal(pcRelative(d).target,pcRelative(d).fallthrough);vm.run_cycles(1);assert.equal(vm.read_pc(),P+4n);vm.run_cycles(2);assert.equal(vm.read_pc(),P+12n);assert.equal(mappedEncoding(b,vm.read_pc(),"b-j").decoded,null);}finally{vm.free();}
  await assert.rejects(()=>build(starter.replace("beq t0,x0,done","beq missing,x0,done"),lesson),/illegal operands|missing/i);
  const html=await readFile(new URL("../site/lessons/read-pc-relative-offsets/index.html",import.meta.url),"utf8"),data=JSON.parse(html.match(/<script type="application\/json" id="lesson-data">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.starter,starter);assert.equal(data.chapterDrafts.exercise.starter,exercise);assert.equal(data.chapterDrafts.comparison.starter,comparison);assert.doesNotMatch(html,/mermaid/i);assert.equal([...html.matchAll(/id="debug"/g)].length,1);
});
