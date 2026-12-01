// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";

const content=new URL("../../content/chapter-5/",import.meta.url);
const read=name=>readFile(new URL(name,content),"utf8");
const signed=value=>BigInt.asIntN(64,BigInt(value));
const bytes=value=>Array.from({length:8},(_,index)=>Number(value>>BigInt(8*index)&255n));
const savedWatch={id:"saved-return",base:"sp",offset:8,width:8};
const symbol=(built,name)=>BigInt(built.symbols.find(entry=>entry.name===name).address);
const rowPC=(built,source,text)=>{
  const line=source.split("\n").findIndex(row=>row.trim()===text)+1;
  return BigInt(built.disassembly.find(row=>row.sourceLine-built.lineOffset===line).address);
};
const operands=(source,a,b)=>source.replace("addi a0, x0, 7","addi a0, x0, "+a)
  .replace("addi a1, x0, 5","addi a1, x0, "+b);

async function connect(page) {
  await page.goto("/");
  await page.evaluate(async()=>{
    const {Session}=await import("/course/session.js");
    window.callEvents=[];
    window.callSession=new Session(event=>window.callEvents.push(event));
  });
}
async function events(page,type,filter={},after=0) {
  const handle=await page.waitForFunction(({type,filter,after})=>{
    const tail=window.callEvents.slice(after);
    return tail.find(event=>event.type===type&&Object.entries(filter).every(([key,value])=>event[key]===value))
      ?? tail.find(event=>event.type==="error");
  },{type,filter,after},{timeout:45000});
  return handle.jsonValue();
}
async function start(page,name,source,at) {
  const lesson=JSON.parse(await read(name+".json"));
  const line=source.split("\n").findIndex(row=>row.trim()===at)+1;
  expect(line).toBeGreaterThan(0);
  await page.evaluate(({lesson,source,line,watches})=>{
    window.callEvents=[];
    window.callSession.start({lesson,source,debug:true,startAtBreakpoint:true,
      breakpoints:{lines:[line]},watches},{showIntro:false}).catch(()=>{});
  },{lesson,source,line,watches:[savedWatch]});
  const built=await events(page,"built");
  expect(built.type,built.message).toBe("built");
  expect(built.program).toBe(source);
  return built;
}
async function begin(page,built,source,at) {
  const snapshot=await events(page,"snapshot",{pauseId:1});
  expect(snapshot.type,snapshot.message).toBe("snapshot");
  expect(BigInt(snapshot.pc)).toBe(rowPC(built,source,at));
  expect(snapshot.state.initial.sp).toBe(snapshot.state.registers.sp);
  expect(BigInt(snapshot.state.stack.address)).toBe(BigInt(snapshot.state.registers.sp));
  expect(snapshot.state.stack.bytes).toHaveLength(64);
  return snapshot;
}
async function step(page,prior) {
  await page.evaluate(()=>window.callSession.step());
  const result=await events(page,"snapshot",{pauseId:prior.pauseId+1});
  if(result.type==="snapshot") {
    expect(result.trace.from).toBe(prior.pc);
    expect(result.trace.to).toBe(result.pc);
  }
  return result;
}
async function finish(page) {
  await page.evaluate(()=>window.callSession.continue());
  const result=await events(page,"done");
  expect(result.type,result.message).toBe("done");
}
function snapshot(event,{pc,sp,ra,a0,a1,t2,t3,s0}) {
  expect(event.type,event.message).toBe("snapshot");
  if(pc!==undefined) expect(BigInt(event.pc)).toBe(pc);
  for(const [key,value] of Object.entries({sp,ra,a0,a1,t2,t3,s0})) {
    if(value!==undefined) expect(signed(event.state.registers[key]),key).toBe(BigInt(value));
  }
  expect(BigInt(event.state.stack.address)).toBe(BigInt(event.state.registers.sp));
}
function slot(event,currentSp,returnAddress) {
  const watch=event.state.watches.find(sample=>sample.id==="saved-return");
  expect(BigInt(watch.address)).toBe(currentSp+8n);
  expect(watch.bytes).toHaveLength(8);
  if(returnAddress!==undefined) {
    expect(watch.bytes).toEqual(bytes(returnAddress));
    expect(event.state.stack.bytes.slice(8,16)).toEqual(watch.bytes);
  }
  return watch;
}

test("5.1 and 5.2 production worker binds real leaf calls and caller return",async({page},info)=>{
  test.skip(info.project.name!=="desktop","The worker protocol is viewport-independent");
  await connect(page);
  for(const [name,file,a,b,sum,sentinel] of [
    ["leaf-call","leaf-call",7,5,12,false],
    ["leaf-call","leaf-call",3,8,11,false],
    ["argument-return-convention","argument-return-convention-sentinel",-4,2,-2,true],
  ]) {
    const at="jal ra, add_pair";
    const source=operands(await read(file+".s"),a,b);
    const built=await start(page,name,source,at);
    const entry=await begin(page,built,source,at);
    const S=BigInt(entry.state.registers.sp), R=symbol(built,"after_call");
    const F=symbol(built,"add_pair");
    expect(R).toBe(BigInt(entry.pc)+4n);
    snapshot(entry,{sp:S,a0:a,a1:b});
    const called=await step(page,entry);
    snapshot(called,{pc:F,sp:S,ra:R,a0:a,a1:b});
    const returnNext=await step(page,called);
    snapshot(returnNext,{pc:F+4n,sp:S,ra:R,a0:sum});
    const returned=await step(page,returnNext);
    snapshot(returned,{pc:R,sp:S,ra:R,a0:sum});
    const copied=await step(page,returned);
    snapshot(copied,{sp:S,t2:sum});
    if(sentinel) snapshot(await step(page,copied),{sp:S,s0:99,t3:99});
    await finish(page);
    console.log("LEAF",JSON.stringify({a,b,beforePC:entry.pc,entryPC:called.pc,returnPC:returned.pc,
      actualRA:returned.state.registers.ra,actualSP:returned.state.registers.sp,result:copied.state.registers.t2}));
  }
});

test("5.3 and 5.4 production worker observes reserved stack and authentic repaired returns",async({page},info)=>{
  test.skip(info.project.name!=="desktop","The worker protocol is viewport-independent");
  test.setTimeout(120000);
  await connect(page);
  const callers=new Set();
  for(const [index,a,b,result] of [[-1,7,5,24],[0,0,9,18],[1,-4,2,-4],[2,13,13,52]]) {
    const name=index<0?"stack-frame":"nested-call-repair";
    const file=index<0?name:"nested-call-repair-reference";
    const at="jal ra, add_then_double";
    let source=operands(await read(file+".s"),a,b);
    if(index>=0) source=source.replace("_start:\n","_start:\n    li s0, 99\n"+"    nop\n".repeat(index))
      .replace("    addi t2, a0, 0\n","    addi t2, a0, 0\n    mv t3, s0\n");
    const built=await start(page,name,source,at);
    let current=await begin(page,built,source,at);
    const S=BigInt(current.state.registers.sp), R=symbol(built,"after_call");
    const outer=symbol(built,"add_then_double"), I=symbol(built,"after_inner"), inner=symbol(built,"add_pair");
    expect(S%16n).toBe(0n);
    expect(R).toBe(BigInt(current.pc)+4n);
    if(index>=0) callers.add(R);
    current=await step(page,current);
    snapshot(current,{pc:outer,sp:S,ra:R,a0:a,a1:b});
    current=await step(page,current);
    snapshot(current,{pc:outer+4n,sp:S-16n,ra:R});
    const beforeSave=slot(current,S-16n);
    current=await step(page,current);
    snapshot(current,{pc:outer+8n,sp:S-16n,ra:R});
    const saved=slot(current,S-16n,R);
    const after=await page.evaluate(()=>{
      const after=window.callEvents.length;
      window.callSession.inspect();
      return after;
    });
    const second=await events(page,"snapshot",{pauseId:current.pauseId,when:"Observed at the current pause"},after);
    snapshot(second,{pc:outer+8n,sp:S-16n,ra:R});
    expect(slot(second,S-16n,R)).toEqual(saved);
    expect(second.trace).toBeNull();
    current=await step(page,current);
    snapshot(current,{pc:inner,sp:S-16n,ra:I,a0:a,a1:b});
    slot(current,S-16n,R);
    current=await step(page,current);
    snapshot(current,{pc:inner+4n,sp:S-16n,ra:I,a0:a+b});
    current=await step(page,current);
    snapshot(current,{pc:I,sp:S-16n,ra:I,a0:a+b});
    current=await step(page,current);
    snapshot(current,{pc:I+4n,sp:S-16n,ra:I,a0:result});
    current=await step(page,current);
    snapshot(current,{pc:I+8n,sp:S-16n,ra:R,a0:result});
    slot(current,S-16n,R);
    current=await step(page,current);
    snapshot(current,{pc:I+12n,sp:S,ra:R,a0:result});
    const liveSlot=slot(current,S);
    expect(liveSlot.address).not.toBe(saved.address);
    const returned=await step(page,current);
    snapshot(returned,{pc:R,sp:S,ra:R,a0:result});
    current=await step(page,returned);
    snapshot(current,{sp:S,t2:result});
    if(index>=0) snapshot(await step(page,current),{sp:S,s0:99,t3:99});
    await finish(page);
    console.log("NESTED",JSON.stringify({index,a,b,outer:outer.toString(16),inner:inner.toString(16),
      outerReturn:returned.pc,innerReturn:I.toString(16),initialSP:returned.state.initial.sp,
      beforeSave,saved,liveSlot,observed:current.state.registers.t2}));
  }
  expect(callers.size).toBe(3);
});

test("5.4 production worker bounds the omitted-save failure without a false return",async({page},info)=>{
  test.skip(info.project.name!=="desktop","The worker protocol is viewport-independent");
  test.setTimeout(90000);
  await connect(page);
  const name="nested-call-repair",at="jal ra, add_then_double";
  const source=await read(name+".s");
  const built=await start(page,name,source,at);
  let current=await begin(page,built,source,at);
  const R=symbol(built,"after_call"), pcs=[];
  let outcome="stopped at test step cap";
  for(let count=0;count<12;count++) {
    pcs.push(current.pc);
    expect(BigInt(current.pc)).not.toBe(R);
    current=await step(page,current);
    if(current.type==="error") {
      outcome=current.message;
      break;
    }
  }
  if(current.type==="snapshot") expect(BigInt(current.pc)).not.toBe(R);
  await page.evaluate(()=>window.callSession.stop());
  console.log("OMITTED_SAVE",JSON.stringify({pcs,expectedCaller:R.toString(16),outcome}));
});
