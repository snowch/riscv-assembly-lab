// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {build,execute} from "../tools/course-runner.js";
import {resolveBreakpoints,linkedInstruction} from "../site/course/debugging.js";
import {REGISTERS} from "../site/course/model.js";
import {decodeU,encodingSourceLine,linkedEncoding,mappedEncoding,decodedCalculation,createEncodingTracker} from "../site/course/encoding-observation.js";
import {starter,exercise,lesson,base,worked,fresh,faults,sourceFor,words,expected,signedUpper,u64} from "./fixtures/encoding-u-cases.js";
const snap=vm=>({registers:Object.fromEntries(REGISTERS.map((r,i)=>[r,vm.read_register(i)]))});
async function actual(c,source=starter){
  source=sourceFor(c,source);const built=await build(source,lesson);
  assert.equal(built.program,source);
  const [P]=resolveBreakpoints(built,{lines:[encodingSourceLine(source,"u")]});
  const result=BigInt(linkedInstruction(built,"inspect_result").address);assert.equal(result,P+16n);
  const {vm,output}=execute(built.elf,{debugEntry:P});
  try{
    const tracker=createEncodingTracker("u",lesson.id),view={context:lesson,build:built,badge:"Paused",stale:false,paused:true,busy:false};
    let previous=null;
    for(let i=0;i<=4;i++){
      const pc=vm.read_pc(),state=snap(vm);assert.equal(pc,P+4n*BigInt(i));
      const o=tracker({...view,pc,state,pauseId:i+1,lastStep:previous?{from:previous.pc,to:pc}:null});
      if(i===0)for(const [r,v] of Object.entries({t0:99n,t1:77n,t2:55n,t3:33n,zero:0n}))assert.equal(state.registers[r],v);
      if(previous){
        const d=previous.decoded,calc=decodedCalculation(d,previous.state),r=d.rd;
        assert.equal(o.last.decoded.word,d.word);assert.equal(o.last.next,pc);assert.equal(BigInt(o.last.before.hex),previous.state.registers[r]);assert.equal(BigInt(o.last.after.hex),state.registers[r]);
        assert.equal(state.registers[r],r==="zero"?0n:calc.value);
        for(const name of REGISTERS)if(name!==r)assert.equal(state.registers[name],previous.state.registers[name],name);
      }
      if(i===4){for(const [r,n] of Object.entries(expected(c,P)))assert.equal(state.registers[r],n,r);assert.equal(tracker({...view,pc,state,stale:true}),null);break;}
      const d=o.current.decoded;assert.equal(d.word,words(c)[i]);assert.equal(d.format,"U");assert.equal(d.rs1,null);assert.equal(d.rs2,null);
      const field=[c.l,c.a,0x80000,0xfffff][i],operation=[c.fault==="first"?"AUIPC":"LUI",c.fault==="second"?"LUI":"AUIPC","LUI","AUIPC"][i];
      assert.equal(d.operation,operation);assert.equal(d.immediate,signedUpper(field));assert.equal(d.immediateBits,BigInt.asUintN(32,signedUpper(field)).toString(2).padStart(32,"0"));
      assert.equal(d.fields.map(f=>f.bits).join(""),words(c)[i].toString(2).padStart(32,"0"));
      assert.deepEqual(d.fields.flatMap(f=>Array.from({length:f.width},(_,j)=>f.high-j)),Array.from({length:32},(_,j)=>31-j));
      assert.equal(decodedCalculation(d,state).value,u64(signedUpper(field)+(operation==="AUIPC"?pc:0n)));
      previous={pc,state,decoded:d};vm.run_cycles(1);
    }
    let serial=output.replaceAll("\r","");for(let i=0;i<1200&&!serial.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let b;(b=vm.get_output())!==0;)if(b!==13)serial+=String.fromCharCode(b);}
    assert.match(serial,/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);
    console.log("Genuine xv6 U case",c,"P",P.toString(16),words(c).map(w=>w.toString(16)));
    return P;
  }finally{vm.free();}
}
test("actual LUI/AUIPC signed values, PC shift, destination discard and guard preservation",async()=>{
  let original;for(const c of worked){const P=await actual(c);if(c===base)original=P;if(c.shift){assert.equal(P,original+4n);assert.deepEqual(words(c),words(base));assert.equal(expected(c,P).t0,expected(base,original).t0);assert.equal(expected(c,P).t1,expected(base,original).t1+4n);}}
});
test("four fresh repairs and each wrong opcode independently",async()=>{
  for(const c of fresh)await actual(c,exercise);
  for(const c of faults){const P=await actual(c,exercise),correct=expected({...c,fault:undefined},P),wrong=expected(c,P);assert.notEqual(P,0n);assert.notEqual(wrong[c.fault==="first"?"t0":"t1"],correct[c.fault==="first"?"t0":"t1"]);assert.equal(wrong[c.fault==="first"?"t1":"t0"],correct[c.fault==="first"?"t1":"t0"]);assert.equal(words(c).filter((w,i)=>w!==words({...c,fault:undefined})[i]).length,1);}
});
test("pure U decoder field coverage, unsupported and ambiguous mapping",()=>{
  const evidence=w=>({word:BigInt(w),pc:0x1000n,bytes:Array(4).fill("00")});
  for(const [word,imm] of [[0x000002b7,0n],[0x7ffff2b7,2147479552n],[0x800002b7,-2147483648n],[0xfffff2b7,-4096n]]){
    const d=decodeU(evidence(word));assert.equal(d.immediate,imm);assert.deepEqual(d.fields.map(f=>[f.high,f.low]),[[31,12],[11,7],[6,0]]);
    assert.equal(d.immediateBits.slice(-12),"000000000000");
  }
  assert.equal(decodeU(evidence(0x00100293)),null);assert.equal(decodeU({...evidence(0x123452b7),bytes:["01","00"]}),null);
  const row={address:0x1000,sourceLine:1,bytes:"b7 52 34 12",text:"lui t0,0x12345"};assert.equal(mappedEncoding({disassembly:[row,{...row,address:0x1004}]},0x1000,"u").decoded,null);
});
test("actual unsupported ADDI, real GNU field error, complete canonical source",async()=>{
  const source=starter.replace("auipc t1,0x1","addi t1,x0,1"),b=await build(source,lesson),[P]=resolveBreakpoints(b,{lines:[encodingSourceLine(source,"u")]});
  const vm=execute(b.elf,{debugEntry:P}).vm;try{vm.run_cycles(1);assert.equal(vm.read_pc(),P+4n);assert.equal(mappedEncoding(b,vm.read_pc(),"u").decoded,null);assert.equal(linkedEncoding(b,vm.read_pc()).word,0x00100313n);}finally{vm.free();}
  await assert.rejects(()=>build(starter.replace("lui t0,0x12345","lui t0,0x100000"),lesson),/immediate|0x100000|range/i);
  const html=await readFile(new URL("../site/lessons/read-upper-immediates/index.html",import.meta.url),"utf8"),data=JSON.parse(html.match(/<script type="application\/json" id="lesson-data">([\s\S]*?)<\/script>/)[1]);assert.equal(data.starter,starter);assert.equal(data.chapterDrafts.exercise.starter,exercise);assert.doesNotMatch(html,/mermaid/i);assert.equal([...html.matchAll(/id="debug"/g)].length,1);
});
