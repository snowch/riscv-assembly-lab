// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";

const content=new URL("../../content/chapter-11/",import.meta.url);
const read=name=>readFile(new URL(name,content),"utf8");
const lesson=JSON.parse(await read("ascii-uppercase.json"));
const binding=lesson.outputObservation;
const watches=Array.from({length:binding.capacity/binding.watchWidth},(_,index)=>({
  id:"output-"+index,base:binding.watchBaseRegister,offset:index*binding.watchWidth,width:binding.watchWidth,
}));
async function event(page,type,filter={}) {
  const handle=await page.waitForFunction(({type,filter})=>
    window.outputEvents.find(value=>value.type===type&&Object.entries(filter).every(([key,expected])=>value[key]===expected))
      ?? window.outputEvents.find(value=>value.type==="error"),{type,filter},{timeout:45000});
  const message=await handle.jsonValue();
  expect(message.type,message.message).toBe(type);
  return message;
}
async function run(page,source,symbol) {
  await page.evaluate(({source,symbol,lesson,watches})=>{
    window.outputEvents=[];
    window.outputSession.start({source,lesson,debug:true,startAtBreakpoint:true,
      breakpoints:{symbols:[symbol]},watches},{showIntro:false}).catch(()=>{});
  },{source,symbol,lesson,watches});
  const built=await event(page,"built");
  expect(built.program).toBe(source);
  const paused=await event(page,"snapshot",{pauseId:1});
  expect(BigInt(paused.pc)).toBe(BigInt(built.symbols.find(value=>value.name===symbol).address));
  return paused;
}
function outputBytes(snapshot) {
  const start=BigInt(snapshot.state.registers[binding.watchBaseRegister]);
  return watches.flatMap(watch=>{
    const actual=snapshot.state.watches.find(value=>value.id===watch.id);
    expect(BigInt(actual.address)).toBe(start+BigInt(watch.offset));
    expect(actual.bytes).toHaveLength(watch.width);
    return actual.bytes;
  });
}
test("11.9 production worker captures actual output byte watches and count for visible sources",async({page},info)=>{
  test.skip(info.project.name!=="desktop","One actual worker protocol replay");
  test.setTimeout(150000);
  await page.goto("/");
  await page.evaluate(async()=>{
    const {Session}=await import("/course/session.js");
    window.outputEvents=[];
    window.outputSession=new Session(value=>window.outputEvents.push(value));
  });
  const reference=await read("ascii-uppercase-reference.s");
  const cases=[
    {name:"unchanged TODO",source:await read("ascii-uppercase.s"),expected:[0,0,0,0,0,0]},
    {name:"visible reference",source:reference,expected:[65,90,48,57,33,10]},
    {name:"wrong upper bound",source:(await read("ascii-uppercase-wrong.s")).replace('input: .ascii "aZ09!\\n"','input: .ascii "z{a@"'),expected:[90,91,65,64]},
    {name:"raw pair",source:reference.replace('input: .ascii "aZ09!\\n"','input: .byte 0,255'),expected:[0,255]},
  ];
  for(const {name,source,expected} of cases) {
    const snapshot=await run(page,source,binding.checkpoint);
    const count=Number(BigInt(snapshot.state.registers[binding.countRegister]));
    const length=Number(BigInt(snapshot.state.registers[binding.lengthRegister]));
    const actual=outputBytes(snapshot).slice(0,length);
    expect(length).toBe(expected.length);
    expect(count).toBe(expected.length);
    expect(actual).toEqual(expected);
    await page.evaluate(()=>window.outputSession.stop());
    console.log("OUTPUT_WATCH",JSON.stringify({name,actualBytes:actual,returnedCount:count,pc:snapshot.pc,
      registerBase:snapshot.state.registers.t1,terminalVerified:false}));
  }
  const invalid=reference.replace('input: .ascii "aZ09!\\n"','input: .ascii "'+"a".repeat(33)+'"');
  const before=await run(page,invalid,"invalid");
  expect(BigInt(before.state.registers.t2)).toBe(33n);
  await page.evaluate(()=>window.outputSession.step());
  const first=await event(page,"snapshot",{pauseId:2});
  await page.evaluate(()=>window.outputSession.step());
  const exit=await event(page,"snapshot",{pauseId:3});
  expect(exit.trace.from).toBe(first.pc);
  expect(BigInt(exit.state.registers.a7)).toBe(2n);
  expect(BigInt(exit.state.registers.a0)).toBe(1n);
  await page.evaluate(()=>window.outputSession.continue());
  await event(page,"done");
  console.log("INVALID_EXIT_WATCH",JSON.stringify({pc:exit.pc,requestedExitStatus:Number(BigInt(exit.state.registers.a0)),
    service:Number(BigInt(exit.state.registers.a7)),completed:true,observedProcessExitStatus:null}));
});
