// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build,execute} from "../tools/course-runner.js";
import {resolveBreakpoints,linkedInstruction} from "../site/course/debugging.js";
import {REGISTERS,registerIndex} from "../site/course/model.js";
import {decodeRAdd,encodingSourceLine,linkedEncoding,mappedEncoding,createEncodingTracker} from "../site/course/encoding-observation.js";
import {starter,exercise,lesson,variants,exercises,sourceFor,bytesOf} from "./fixtures/encoding-add-cases.js";
const bits=n=>BigInt.asUintN(64,BigInt(n));
const snap=vm=>({registers:Object.fromEntries(REGISTERS.map((r,i)=>[r,vm.read_register(i)]))});
async function actual(c,source,wrong=false){
  const built=await build(source,lesson);assert.equal(built.program,source);
  const [pc]=resolveBreakpoints(built,{lines:[encodingSourceLine(source)]});
  assert.ok(pc);const result=BigInt(linkedInstruction(built,"inspect_result").address);
  const row=linkedEncoding(built,pc),word=wrong?0x006283b3:c.word;
  const [operation,operands]=(wrong?"add t2,t0,t1":c.op).split(" ");
  const [rd,rs1,rs2]=operands.split(",").map(registerIndex);
  const independentlyEncoded=(operation==="sub"?0x20:0)*2**25+rs2*2**20+rs1*2**15+rd*2**7+0x33;
  assert.equal(independentlyEncoded,word);
  assert.equal(row.word,BigInt(word));assert.equal(row.bytes.join(" "),bytesOf(word));
  const decoded=mappedEncoding(built,pc).decoded;assert.equal(Boolean(decoded),!c.unsupported);
  if(decoded){assert.equal(decoded.fields.map(f=>f.bits).join(""),BigInt(word).toString(2).padStart(32,"0"));
    assert.equal(decoded.fields.reduce((n,f)=>n+f.width,0),32);
    assert.deepEqual(decoded.fields.flatMap(f=>Array.from({length:f.width},(_,i)=>f.high-i)),Array.from({length:32},(_,i)=>31-i));}
  const {vm,output}=execute(built.elf,{debugEntry:pc});try{
    const start=snap(vm),tracker=createEncodingTracker(),base={context:lesson,build:built,badge:"Paused",stale:false,paused:true,busy:false,pc,state:start,pauseId:1};
    assert.equal(vm.read_pc(),pc);
    for(const [r,n] of Object.entries({t0:c.a,t1:c.b,t2:99,t3:77,t4:55,zero:0}))assert.equal(start.registers[r],bits(n),r);
    const initial=tracker(base);assert.equal(initial.last,null);assert.equal(Boolean(initial.current.decoded),!c.unsupported);
    vm.run_cycles(1);const after=snap(vm),next=vm.read_pc();assert.equal(next,result);assert.equal(next,pc+4n);
    const view={...base,pc:next,state:after,pauseId:2,lastStep:{from:pc,to:next}},obs=tracker(view);
    if(c.unsupported)assert.equal(obs.last,null);
    else {assert.equal(obs.last.decoded.word,BigInt(word));assert.equal(obs.last.next,result);assert.equal(BigInt(obs.last.before.hex),start.registers[decoded.rd]);assert.equal(BigInt(obs.last.after.hex),after.registers[decoded.rd]);assert.deepEqual(tracker(view),obs);}
    assert.equal(obs.current.decoded,null);
    const expected={t0:c.a,t1:c.b,t2:wrong?c.a+c.b:c.values[0],t3:wrong?77:c.values[1],t4:wrong?55:c.values[2],zero:0};
    for(const [r,n] of Object.entries(expected))assert.equal(after.registers[r],bits(n),r);
    if(wrong){assert.notEqual(row.word,BigInt(c.word));assert.notDeepEqual([after.registers.t2,after.registers.t3,after.registers.t4],c.values.map(bits));}
    assert.equal(tracker({...view,stale:true}),null);assert.equal(tracker({...view,badge:"Stopped"}),null);
    let serial=output.replaceAll("\r","");for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);}
    assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
  }finally{vm.free();}
  console.log("Actual linked word and xv6 result:",bytesOf(word),c.op,c.a,c.b,wrong?"wrong starter":c.values);
}
test("3.1 actual linked ADD encoding, values vs fields, destination x0 and unsupported SUB",async()=>{for(const c of variants)await actual(c,sourceFor(c));});
test("four fresh complete programs match target word and actual destination; wrong starter fails both",async()=>{for(const c of exercises){await actual(c,sourceFor({...c,op:"add t2,t0,t1"},exercise),true);await actual(c,sourceFor(c,exercise));}});
test("field boundaries, unsupported lengths/opcodes, ambiguous source and stale capture",()=>{
  const row={address:0x1000,bytes:"b3 83 62 00",sourceLine:10,text:"add t2,t0,t1"};const built={disassembly:[row]};
  const d=mappedEncoding(built,0x1000).decoded;assert.deepEqual(d.fields.map(f=>[f.id,f.high,f.low,f.value]),[["funct7",31,25,0],["rs2",24,20,6],["rs1",19,15,5],["funct3",14,12,0],["rd",11,7,7],["opcode",6,0,51]]);
  for(const bytes of ["b3 83 62 40","b3 93 62 00","93 83 62 00","01 00","zz 00 00 00"])assert.equal(decodeRAdd(linkedEncoding({disassembly:[{...row,bytes}]},0x1000)),null);
  assert.equal(mappedEncoding({disassembly:[row,{...row,address:0x1004}]},0x1000).decoded,null);
  assert.equal(encodingSourceLine(starter+"\nadd t3,t0,t1"),null);assert.equal(encodingSourceLine(starter.replace("add t2, t0, t1","nop")),null);
});
test("same-source canonical generated HTML and no Mermaid; real assembler rejects invalid register",async()=>{
  const html=await readFile(new URL("../site/lessons/read-add-bits/index.html",import.meta.url),"utf8");
  const data=JSON.parse(html.match(/<script type="application\/json" id="lesson-data">([\s\S]*?)<\/script>/)[1]);assert.equal(data.starter,starter);assert.equal(data.chapterDrafts.exercise.starter,exercise);assert.equal(data.kind,"program");
  assert.doesNotMatch(html,/mermaid/i);assert.equal([...html.matchAll(/id="debug"/g)].length,1);
  await assert.rejects(()=>build(starter.replace("add t2, t0, t1","add t2,t0,not_a_reg"),lesson));
});
