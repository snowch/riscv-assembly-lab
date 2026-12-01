// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";

const starter=await readFile(new URL("../../content/chapter-4/load-store-eight-bytes.s",import.meta.url),"utf8");
const lesson=JSON.parse(await readFile(new URL("../../content/chapter-4/load-store-eight-bytes.json",import.meta.url),"utf8"));
const registerPattern="0x1122334455667788";
const bytes=value=>Array.from({length:8},(_,index)=>Number(BigInt(value)>>BigInt(8*index)&255n));
const guard=bytes("0x0102030405060708");
const watch=(id,base,offset,width=8)=>({id,base,offset,width});
const read=(snapshot,id)=>snapshot.state.watches.find(sample=>sample.id===id);
const signed12=value=>Number(BigInt.asIntN(12,BigInt(value)));

async function connect(page) {
  await page.goto("/");
  await page.evaluate(async()=>{
    const {Session}=await import("/course/session.js");
    window.ldstEvents=[];
    window.ldstSession=new Session(event=>window.ldstEvents.push(event));
  });
}
async function waitEvent(page,type,filter={}) {
  const handle=await page.waitForFunction(({type,filter})=>
    window.ldstEvents.find(event=>event.type===type&&Object.entries(filter).every(([key,value])=>event[key]===value))
      ?? window.ldstEvents.find(event=>event.type==="error"),{type,filter},{timeout:45000});
  const event=await handle.jsonValue();
  expect(event.type,event.message).toBe(type);
  return event;
}
async function start(page,source,instruction,watches) {
  const line=source.split("\n").findIndex(row=>row.trim()===instruction)+1;
  expect(line).toBeGreaterThan(0);
  await page.evaluate(({source,line,watches,lesson})=>{
    window.ldstEvents=[];
    window.ldstSession.start({
      source,lesson,
      debug:true,startAtBreakpoint:true,breakpoints:{lines:[line]},watches,
    },{showIntro:false}).catch(()=>{});
  },{source,line,watches,lesson});
}
function machineWord(row) {
  return BigInt("0x"+row.bytes.split(" ").reverse().join(""));
}
function byteVector(snapshot,A,expectedSource,expectedDestination) {
  for(const [id,offset,expected] of [["guard",0,guard],["source",8,expectedSource],["destination",16,expectedDestination]]) {
    expect(BigInt(read(snapshot,id).address)).toBe(A+BigInt(offset));
    expect(read(snapshot,id).bytes).toEqual(expected);
  }
}
const programs=[
  {name:"starter",base:0,load:8,store:16,data:registerPattern},
  {name:"visible offset edit",base:0,load:0,store:16,data:registerPattern},
  {name:"independent ff",base:8,load:0,store:8,data:"0xff"},
  {name:"independent negative bit pattern",base:8,load:0,store:8,data:"0x8000000000000001"},
  {name:"independent zero",base:8,load:0,store:8,data:"0"},
  {name:"signed negative offset",base:16,load:-8,store:0,data:registerPattern},
  {name:"relocated linked symbol",base:0,load:8,store:16,data:registerPattern,dataPadding:16},
];

test("4.2 production worker reports real linked LD and SD snapshots",async({page},info)=>{
  test.skip(info.project.name!=="desktop","The real worker protocol is viewport-independent");
  test.setTimeout(120000);
  await connect(page);
  let starterAddress;
  for(const {name,base,load,store,data,dataPadding} of programs) {
    const loadText="ld t1, "+load+"(t0)",storeText="sd t1, "+store+"(t0)";
    let source=starter.replace(registerPattern,data).replace(
      "    ld t1, 8(t0)\n    sd t1, 16(t0)",
      (base?"    addi t0, t0, "+base+"\n":"")+"    "+loadText+"\n    "+storeText,
    );
    if(dataPadding) source=source.replace("lesson_data:","    .zero "+dataPadding+"\nlesson_data:");
    const fixed=[watch("guard","lesson_data",0),watch("source","lesson_data",8),watch("destination","lesson_data",16)];
    await start(page,source,loadText,[...fixed,watch("effective","t0",load)]);
    const built=await waitEvent(page,"built");
    const original=await waitEvent(page,"snapshot",{pauseId:1});
    expect(built.program).toBe(source);
    expect(built.hasDataSymbol).toBe(true);
    const A=BigInt(built.data);
    starterAddress??=A;
    expect(A).toBe(starterAddress+BigInt(dataPadding??0));
    expect(A%8n).toBe(0n);
    expect(BigInt(original.state.registers.t0)).toBe(A+BigInt(base));
    byteVector(original,A,bytes(data),bytes(0));
    const loadLine=source.split("\n").findIndex(line=>line.trim()===loadText)+1;
    const storeLine=source.split("\n").findIndex(line=>line.trim()===storeText)+1;
    const ld=built.disassembly.find(row=>row.sourceLine-built.lineOffset===loadLine);
    const sd=built.disassembly.find(row=>row.sourceLine-built.lineOffset===storeLine);
    expect(BigInt(original.pc)).toBe(BigInt(ld.address));
    const loadWord=machineWord(ld),storeWord=machineWord(sd);
    expect(Number(loadWord&0x7fn)).toBe(3);
    expect(Number(storeWord&0x7fn)).toBe(0x23);
    expect(Number(loadWord>>12n&7n)).toBe(3);
    expect(Number(storeWord>>12n&7n)).toBe(3);
    expect(signed12(loadWord>>20n)).toBe(load);
    expect(signed12((storeWord>>25n)<<5n|(storeWord>>7n&31n))).toBe(store);
    const value=base+load?BigInt(data):0x0102030405060708n;
    expect(BigInt(read(original,"effective").address)).toBe(A+BigInt(base+load));
    expect(read(original,"effective").bytes).toEqual(bytes(value));
    await page.evaluate(()=>window.ldstSession.step());
    const loaded=await waitEvent(page,"snapshot",{pauseId:2});
    expect(BigInt(loaded.pc)).toBe(BigInt(sd.address));
    expect(BigInt(loaded.trace.from)).toBe(BigInt(ld.address));
    expect(BigInt(loaded.state.registers.t1)).toBe(value);
    byteVector(loaded,A,bytes(data),bytes(0));
    await page.evaluate(()=>window.ldstSession.step());
    const stored=await waitEvent(page,"snapshot",{pauseId:3});
    expect(BigInt(stored.trace.from)).toBe(BigInt(sd.address));
    expect(BigInt(stored.pc)).toBe(BigInt(sd.address)+4n);
    expect(BigInt(stored.state.registers.t1)).toBe(value);
    byteVector(stored,A,bytes(data),bytes(value));
    await page.evaluate(()=>window.ldstSession.continue());
    await waitEvent(page,"done");
    console.log("LDST",JSON.stringify({name,symbol:A.toString(16),pc:[original.pc,loaded.pc,stored.pc],
      words:[loadWord.toString(16),storeWord.toString(16)],value:stored.state.registers.t1,
      after:stored.state.watches.slice(0,3)}));
  }
});

test("4.2 the generic production step still executes a different load width",async({page},info)=>{
  test.skip(info.project.name!=="desktop","The real worker protocol is viewport-independent");
  await connect(page);
  const source=starter.replace("ld t1, 8(t0)","lw t1, 8(t0)");
  await start(page,source,"lw t1, 8(t0)",[watch("source","lesson_data",8)]);
  const built=await waitEvent(page,"built");
  const current=await waitEvent(page,"snapshot",{pauseId:1});
  expect(built.program).toBe(source);
  const word=machineWord(built.disassembly.find(row=>BigInt(row.address)===BigInt(current.pc)));
  expect(Number(word&0x7fn)).toBe(3);
  expect(Number(word>>12n&7n)).toBe(2);
  await page.evaluate(()=>window.ldstSession.step());
  const after=await waitEvent(page,"snapshot",{pauseId:2});
  expect(BigInt(after.state.registers.t1)).toBe(0x55667788n);
  expect(read(after,"source").bytes).toEqual(bytes(registerPattern));
  await page.evaluate(()=>window.ldstSession.continue());
  await waitEvent(page,"done");
  console.log("DISTINCT_WIDTH",JSON.stringify({word:word.toString(16),pc:current.pc,
    actualAfterStep:after.state.registers.t1}));
});

test("4.2 production worker reports watch limits and the absent-symbol fallback",async({page},info)=>{
  test.skip(info.project.name!=="desktop","The real worker protocol is viewport-independent");
  await connect(page);
  const source=starter.replaceAll("lesson_data","renamed_data");
  const watches=[watch("fallback","lesson_data",8),watch("outside","zero",-8),
    watch("over-limit","t0",4097),watch("unsupported-width","t0",0,3),
    watch("r0","t0",0),watch("r1","t0",1),watch("r2","t0",2),
    watch("r3","t0",3),watch("ninth","t0",4)];
  await start(page,source,"ld t1, 8(t0)",watches);
  const built=await waitEvent(page,"built");
  const snapshot=await waitEvent(page,"snapshot",{pauseId:1});
  expect(built.program).toBe(source);
  expect(built.hasDataSymbol).toBe(false);
  expect(built.symbols.some(symbol=>symbol.name==="lesson_data")).toBe(false);
  expect(read(snapshot,"over-limit")).toBeUndefined();
  expect(read(snapshot,"unsupported-width")).toBeUndefined();
  expect(read(snapshot,"ninth")).toBeUndefined();
  expect(read(snapshot,"outside").bytes).toEqual(Array(8).fill(null));
  expect(read(snapshot,"fallback")).toBeDefined();
  await page.evaluate(()=>window.ldstSession.step());
  const stepped=await waitEvent(page,"snapshot",{pauseId:2});
  expect(BigInt(stepped.state.registers.t1)).toBe(BigInt(registerPattern));
  await page.evaluate(()=>window.ldstSession.continue());
  await waitEvent(page,"done");
  console.log("WATCH_LIMITS",JSON.stringify({hasDataSymbol:built.hasDataSymbol,fallback:read(snapshot,"fallback"),
    outside:read(snapshot,"outside"),actualAfterStep:stepped.state.registers.t1}));
});
