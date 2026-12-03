// Complete visible learner projects only. Read actual worker artifact records,
// linked symbols and observed CPU registers. No fabricated execution data.
import { expect,test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fillSource,openTools } from "../browser/editor-helpers.js";
import { readProjectArchive } from "../../site/course/project-workspace.js";

const picker=p=>p.locator("#project-file-picker");
const source=p=>p.locator("#source");
const status=p=>p.locator("#state-badge");
const current=p=>p.locator("[data-live-step=current]");
const result=p=>p.locator("[data-live-step=destination]");
const objView=p=>p.locator("#project-object-summary");
const elfView=p=>p.locator("#project-elf-summary");
const fmt=n=>"0x"+BigInt.asUintN(64,BigInt(n)).toString(16).padStart(16,"0");
const digest=b=>createHash("sha256").update(b).digest("hex");
const waitStatus=async(p,s)=>expect(status(p)).toHaveText(s,{timeout:60000});
test.beforeEach(async({page},info)=>{if(info.project.name==="phone")await page.setViewportSize({width:360,height:800});});
async function initial(p,id){
 const g=await p.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect(),e=r("#source-editor"),a=r(".build-toolbar"),b=r("#project-assemble"),l=r("#project-link"),run=r("#run");
  return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,gap:a.top-e.bottom,assemble:b.bottom,link:l.bottom,run:run.bottom,scroll:scrollY};
 });
 expect(g.gap).toBe(0);expect(g.overflow).toBe(0);expect(g.scroll).toBe(0);
 expect(g.assemble).toBeLessThanOrEqual(g.height);expect(g.link).toBeLessThanOrEqual(g.height);expect(g.run).toBeLessThanOrEqual(g.height);
 console.log("VI_INITIAL",JSON.stringify({id,...g}));
}
async function selectDraft(p,key){
 if(key.startsWith("countedLoop")||key.startsWith("saturationPolicy"))await openDetails(p,"project-secondary-activities");
 await p.locator('[data-chapter-draft="'+key+'"]').first().click();
}
async function open(p,id,files,key){
 await p.goto("/lessons/"+id+"/");
 await expect(picker(p)).toBeVisible();
 await initial(p,id);
 if(key)await selectDraft(p,key);
 await expect(picker(p).locator("option")).toHaveText(files);
 await expect(p.locator("#run")).toHaveText("Run to result");
}
async function choose(p,name,expected){
 await picker(p).selectOption(name);await expect(p.locator("#source-heading")).toHaveText(name);
 if(expected!==undefined)await expect(source(p)).toHaveValue(expected);
}
async function openDetails(p,id){
 const details=p.locator("#"+id);
 if(!await details.evaluate(e=>e.open))await details.locator(":scope > summary").click();
}
async function raw(p,kind){
 const name=kind==="assembly"?"#project-assembly-records":"#project-linked-records";
 const text=await p.locator(name).textContent();
 return JSON.parse(text.split("Full records")[1].trim());
}
async function assemble(p,count){
 await p.locator("#project-assemble").click();await waitStatus(p,"Assembled");
 await expect(p.locator("#project-build-summary")).toContainText(count+" actual assembled objects · no linked executable");
 await expect(p.locator("#project-linked-artifacts")).toBeHidden();
 await expect(p.locator("#chapter-live-step")).toBeHidden();
 const records=await raw(p,"assembly");
 expect(records.objects).toHaveLength(count);
 for(const o of records.objects){
  expect(o.type).toBe("ET_REL");expect(o.machine).toBe(243);expect(o.sha256).toMatch(/^[0-9a-f]{64}$/);
  await expect(objView(p)).toContainText(o.name+" · ET_REL");
 }
 return records;
}
async function link(p){
 await p.locator("#project-link").click();await waitStatus(p,"Linked");
 await expect(p.locator("#project-build-summary")).toContainText("linked ELF");
 await expect(p.locator("#chapter-live-step")).toBeHidden();
 const elf=await raw(p,"linked");
 expect(elf.type).toBe(2);expect(elf.machine).toBe(243);expect(elf.elfClass).toBe(2);expect(elf.encoding).toBe(1);
 expect(elf.magic).toEqual([127,69,76,70]);
 await expect(elfView(p)).toContainText("ET_EXEC (executable) · entry "+fmt(elf.entry));
 return elf;
}
function sym(elf,name){
 const record=elf.symbols.find(s=>s.name===name&&s.sectionIndex!==0);
 expect(record,name+" actual linked symbol").toBeTruthy();return BigInt(record.value);
}
const capture=records=>records.objects.map(o=>({name:o.name,sha256:o.sha256}));
async function run(p,...obs){
 await p.locator("#run").click();await waitStatus(p,"Paused");
 await expect(current(p)).toContainText("inspect_result");
 for(const o of obs)await expect(result(p)).toContainText(o);
 await expect(result(p)).toContainText("sp matches actual entry");
}
async function finish(p){await p.locator("#continue").click();await waitStatus(p,"Finished");}
async function debugAt(p,address){
 await p.locator("#debug").click();await waitStatus(p,"Paused");
 await expect(current(p)).toContainText(fmt(address));
}
async function stepTo(p,address){
 await p.locator("#step").click();await waitStatus(p,"Paused");
 await expect(current(p)).toContainText(fmt(address),{timeout:45000});
}
async function continueTo(p,address){
 await p.locator("#continue").click();await waitStatus(p,"Paused");
 await expect(current(p)).toContainText(fmt(address),{timeout:45000});
}
async function readReg(p,name,n){
 await openTools(p,"registers");await expect(p.locator("#"+name+"-decimal")).toHaveText(String(n));
}
async function archive(p){
 const pending=p.waitForEvent("download");await p.locator("#download").click();
 return await (await pending).path();
}
async function elfDownload(p,hash){
 await openTools(p,"program");const pending=p.waitForEvent("download");await p.locator("#download-elf").click();
 const bytes=await readFile(await (await pending).path());expect(digest(bytes)).toBe(hash);return bytes;
}
function zipBytes(bytes){
 const entries=new Map();let pos=0;
 while(bytes.readUInt32LE(pos)===0x04034b50){
  expect(bytes.readUInt16LE(pos+8)).toBe(0);expect(bytes.readUInt16LE(pos+6)).toBe(0);
  const size=bytes.readUInt32LE(pos+18),nameLength=bytes.readUInt16LE(pos+26),extra=bytes.readUInt16LE(pos+28);
  expect(bytes.readUInt32LE(pos+22)).toBe(size);
  const name=bytes.subarray(pos+30,pos+30+nameLength).toString("utf8"),start=pos+30+nameLength+extra,end=start+size;
  expect(entries.has(name)).toBeFalsy();expect(end).toBeLessThanOrEqual(bytes.length);
  entries.set(name,bytes.subarray(start,end));pos=end;
 }
 expect(bytes.readUInt32LE(pos)).toBe(0x02014b50);
 return entries;
}
async function evidenceZip(p,expected,assembled,elf,options){
 await openDetails(p,"project-linked-artifacts");
 const pending=p.waitForEvent("download");await p.locator("#project-download-evidence").click();
 const entries=zipBytes(await readFile(await (await pending).path()));
 expect([...entries.keys()].sort()).toEqual([...Object.keys(expected),...assembled.objects.map(o=>o.name),"project-options.json","project.elf","build.json"].sort());
 const entry=name=>entries.get(name);
 for(const [name,text] of Object.entries(expected))expect(entry(name).toString()).toBe(text);
 for(const item of assembled.objects)expect(digest(entry(item.name))).toBe(item.sha256);
 expect(digest(entry("project.elf"))).toBe(elf.sha256);
 const info=JSON.parse(entry("build.json").toString()),sourceOptions=JSON.parse(entry("project-options.json").toString());
 expect(sourceOptions).toEqual({schema:1,entry:"start.s",buildOptions:options});
 expect(info.schema).toBe(1);expect(info.entry).toBe("start.s");expect(info.buildOptions).toEqual(options);
 expect(info.files).toEqual(assembled.files);expect(info.objects).toEqual(assembled.objects);expect(info.elf).toEqual(elf);
 expect(info.commands.some(c=>c.tool==="GNU ld"&&c.args.includes("user.ld"))).toBeTruthy();
 expect(info.commands.some(c=>c.tool==="TinyCC compile_program"&&c.args.includes("calculate.c"))).toBeTruthy();
 const pins=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).toolchainPins);
 expect(info.loadedTools.map(t=>t.name).sort()).toEqual(["GNU as","GNU ld","GNU objdump","TinyCC"].sort());
 for(const t of info.loadedTools){expect(t.sha256).toBe(pins[t.name].sha256);expect(t.pinnedIdentity).toBe(pins[t.name].identity);}
 console.log("VI_EVIDENCE_ZIP",JSON.stringify({files:[...entries.keys()],source:info.files,objects:capture({objects:info.objects}),elf:info.elf.sha256,tools:info.loadedTools}));
 return info;
}
async function currentProject(p,key="explore"){
 return p.evaluate(k=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts[k],key);
}
async function assertFileIdentity(records,expected){
 expect(Object.fromEntries(records.files.map(x=>[x.name,x.sha256]))).toEqual(Object.fromEntries(Object.entries(expected).map(([name,text])=>[name,digest(text)])));
}
async function geometry(p,label){
 const g=await p.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect(),e=r("#source-editor"),a=r(".build-toolbar"),f=r("[data-live-step=destination]");
  return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,gap:a.top-e.bottom,resultBottom:f.bottom,resultTop:f.top};
 });
 expect(g.gap).toBe(0);expect(g.overflow).toBe(0);
 expect(g.resultTop).toBeGreaterThanOrEqual(0);expect(g.resultBottom).toBeLessThanOrEqual(g.height);
 console.log("VI_ACTION",JSON.stringify({label,...g}));
}
async function watch(p,address,base,width,expected){
 await openTools(p,"debugger");
 await p.locator("#debug-memory-base").selectOption("lesson_data");
 const offset=Number(address-base);
 await p.locator("#debug-memory-offset").fill(String(offset));
 await p.locator("#debug-memory-width").selectOption(String(width));
 const card=p.locator("#debug-memory-watches .debug-watch-card").filter({hasText:"Program memory base + "+offset+" · "+width});
 if(!await card.count())await p.locator("#debug-memory-add").click();
 await expect(card).toContainText("signed "+expected);
 return card;
}

test("6.3 actual named PC-relative relocation pair, edited linked target and stepped result",async({page:p})=>{
 test.setTimeout(180000);
 await open(p,"pc-relative-relocations",["start.s","data.s","user.ld"]);
 const assembly=await assemble(p,2),start=assembly.objects.find(o=>o.name==="start.o");
 const high=start.relocations.find(r=>r.type===23&&r.symbol.name==="item"),low=start.relocations.find(r=>r.type===24&&r.symbol.name==="anchor");
 expect(high).toBeTruthy();expect(low).toBeTruthy();expect(high.section).toBe(".text");expect(low.section).toBe(".text");
 expect(high.offset).toBe("0");expect(low.offset).toBe("4");
 await expect(objView(p)).toContainText(high.typeName);await expect(objView(p)).toContainText(low.typeName);
 const elf=await link(p),P=sym(elf,"anchor"),A=sym(elf,"item"),H=(A-P+2048n)>>12n;
 await expect(elfView(p)).toContainText("Calculated D=A−P = "+(A-P)+"; high "+H+"; low "+(A-P-(H<<12n)));
 await openDetails(p,"project-artifacts");await expect(p.locator("#project-disassembly")).toContainText("auipc");
 await debugAt(p,P);
 await stepTo(p,P+4n);await readReg(p,"t0",P+(H<<12n));
 await stepTo(p,P+8n);await readReg(p,"t0",A);
 await stepTo(p,sym(elf,"inspect_result"));await expect(result(p)).toContainText("Actual s1 = 37");
 await finish(p);
 await choose(p,"data.s");const data=await source(p).inputValue();
 await fillSource(p,data.replace("item: .dword 37",".space 8\nitem: .dword -1"));
 await expect(elfView(p)).toBeHidden();await assemble(p,2);const edited=await link(p);
 const newP=sym(edited,"anchor"),newA=sym(edited,"item");expect(newA-A).toBe(8n);
 await debugAt(p,newP);await stepTo(p,newP+4n);await stepTo(p,newP+8n);await readReg(p,"t0",newA);
 await stepTo(p,sym(edited,"inspect_result"));await expect(result(p)).toContainText("Actual s1 = -1");
 await finish(p);
 console.log("VI_63",JSON.stringify({hi:high,lo:low,anchor:fmt(P),item:fmt(A),editedItem:fmt(newA)}));
});

test("6.4 same actual objects linked twice, widths and genuine return address",async({page:p})=>{
 test.setTimeout(180000);
 await open(p,"linker-relaxation",["start.s","increment.s","user.ld"]);
 const first=await assemble(p,2);
 expect(first.objects.find(o=>o.name==="start.o").relocations.some(r=>r.type===51)).toBeTruthy();
 const unrelaxed=await link(p);
 expect(sym(unrelaxed,"return_here")-sym(unrelaxed,"call_site")).toBe(8n);
 await expect(elfView(p)).toContainText("linked span 8 bytes");
 await openDetails(p,"project-artifacts");await expect(p.locator("#project-disassembly")).toContainText("auipc");
 await openDetails(p,"project-build-details");await p.locator("#project-linker-relax").check();
 await expect(p.locator("#project-link")).toHaveText("Relink captured objects");
 const relaxed=await link(p);
 expect(sym(relaxed,"return_here")-sym(relaxed,"call_site")).toBe(4n);
 await expect(elfView(p)).toContainText("linked span 4 bytes");
 expect(relaxed.sha256).not.toBe(unrelaxed.sha256);expect(capture(await raw(p,"assembly"))).toEqual(capture(first));
 await openDetails(p,"project-artifacts");await expect(p.locator("#project-disassembly")).toContainText("jal");
 // Both actual machine call forms and observed ra/return, no simulated trace.
 for(const [elf,enabled] of [[relaxed,true],[unrelaxed,false]]){
  if(!enabled){await p.locator("#project-linker-relax").uncheck();const again=await link(p);expect(again.sha256).toBe(elf.sha256);expect(capture(await raw(p,"assembly"))).toEqual(capture(first));}
  await debugAt(p,sym(elf,"call_site"));
  if(!enabled)await stepTo(p,sym(elf,"call_site")+4n);
  await stepTo(p,sym(elf,"increment"));await readReg(p,"ra",sym(elf,"return_here"));
  await continueTo(p,sym(elf,"return_here"));await expect(result(p)).toContainText("a0 = 8");
  await continueTo(p,sym(elf,"inspect_result"));await expect(result(p)).toContainText("Actual s1 = 8");
  await finish(p);
 }
 console.log("VI_64",JSON.stringify({objects:capture(first),unrelaxed:unrelaxed.sha256,relaxed:relaxed.sha256,widths:[8,4]}));
});

test("6.5 actual ELF details and linked scratch size from current edited project",async({page:p})=>{
 test.setTimeout(180000);
 await open(p,"elf-headers-segments",["start.s","double.s","user.ld"]);
 await assemble(p,2);const starter=await link(p);
 expect(BigInt(starter.entry)).toBe(sym(starter,"_start"));
 const bss=starter.sections.find(s=>s.name===".bss");
 expect(bss.type).toBe(8);expect(bss.size).toBe("8");
 await expect(elfView(p)).toContainText(".bss · NOBITS · 8 B");
 expect(starter.segments.some(s=>s.type===1&&BigInt(s.memsz)>BigInt(s.filesz))).toBeTruthy();
 for(const seg of starter.segments.filter(s=>s.type===1))await expect(elfView(p)).toContainText("virtual "+fmt(seg.vaddr)+" · file "+seg.filesz+" B · memory "+seg.memsz+" B");
 await openDetails(p,"project-linked-artifacts");await expect(p.locator("#project-linked-records")).toContainText("ELF type 2, class 2, machine 243");
 await run(p,"Actual s1 = 42");await geometry(p,"6.5 starter");await finish(p);
 await choose(p,"start.s");await fillSource(p,(await source(p).inputValue()).replace("sd s1,0(t1)","sd s1,16(t1)").replace("scratch: .zero 8","scratch: .zero 24"));
 await assemble(p,2);const updated=await link(p);
 expect(updated.sections.find(s=>s.name===".bss").size).toBe("24");
 await expect(elfView(p)).toContainText(".bss · NOBITS · 24 B");
 await debugAt(p,sym(updated,"_start"));
 expect(BigInt(updated.entry)).toBe(sym(updated,"_start"));
 await continueTo(p,sym(updated,"double_value"));
 await openDetails(p,"project-artifacts");
 const labels=await p.locator("#project-objects").textContent(),match=labels.match(/Program memory base · (0x[\da-f]+)/i);expect(match).toBeTruthy();
 const base=BigInt(match[1]),scratch=sym(updated,"scratch");
 const watches=[];for(const i of [0n,8n,16n])watches.push(await watch(p,scratch+i,base,8,0));
 // Follow the actual return boundary and linked instructions up to SD, then
 // step precisely that store. The displayed watches belong to each pause.
 const disassembly=await p.locator("#project-disassembly").textContent();
 const store=disassembly.split("\n").find(row=>/\bsd\s+s1,\s*16\(t1\)/.test(row));
 expect(store,"actual linked SD").toBeTruthy();
 const storePc=BigInt(store.match(/^0x[\da-f]+/i)[0]);
 await openTools(p,"registers");
 const returnPc=BigInt(await p.locator("#ra-decimal").textContent());
 await continueTo(p,returnPc);
 for(let address=returnPc+4n;address<=storePc;address+=4n)await stepTo(p,address);
 for(const card of watches)await expect(card).toContainText("signed 0");
 await stepTo(p,sym(updated,"inspect_result"));
 await expect(result(p)).toContainText("Actual s1 = 42");
 await expect(watches[0]).toContainText("signed 0");await expect(watches[1]).toContainText("signed 0");await expect(watches[2]).toContainText("signed 42");
 await finish(p);
 console.log("VI_65",JSON.stringify({entry:starter.entry,segments:starter.segments,bss:[bss.size,updated.sections.find(s=>s.name===".bss").size],scratch:fmt(scratch)}));
});

test("6.6 visible exact layout script controls linked symbols, PT_LOAD and current result",async({page:p})=>{
 test.setTimeout(180000);
 await open(p,"linker-scripts-placement",["start.s","layout.ld"]);
 await choose(p,"layout.ld");const original=await source(p).inputValue();
 const edited=original.replace("0x12000","0x14000");expect(edited).not.toBe(original);
 for(const [layout,base] of [[original,0x12000n],[edited,0x14000n]]){
  await choose(p,"layout.ld");await fillSource(p,layout);
  const assembled=await assemble(p,1);expect(assembled.files.find(f=>f.name==="layout.ld").sha256).toBe(digest(layout));
  const elf=await link(p);
  expect(BigInt(elf.entry)).toBe(0x10000n);expect(sym(elf,"value")).toBe(base);expect(sym(elf,"buffer")).toBe(base+8n);
  expect(elf.segments.filter(s=>s.type===1).map(s=>[BigInt(s.vaddr),s.flags])).toEqual([[0x10000n,5],[base,6]]);
  await expect(elfView(p)).toContainText(fmt(base));
  await debugAt(p,sym(elf,"before_store"));
  await readReg(p,"t0",base);await readReg(p,"t1",base+8n);
  const w0=await watch(p,base+8n,base,8,0),w1=await watch(p,base+16n,base,8,0);
  await stepTo(p,sym(elf,"inspect_result"));await expect(result(p)).toContainText("Actual s1 = 19");
  await expect(w0).toContainText("signed 19");await expect(w1).toContainText("signed 0");
  await finish(p);
 }
 console.log("VI_66",JSON.stringify({bases:["0x12000","0x14000"],sourceSha:digest(edited)}));
});

test("6.7 actual mixed-object diagnostic repair, counted C and saturated unsigned results",async({page:p})=>{
 test.setTimeout(240000);
 await open(p,"mixed-project-repair",["start.s","calculate.c","add.s","user.ld"]);
 const first=await assemble(p,3);
 expect(first.objects.find(o=>o.name==="calculate.o").symbols.some(s=>s.name==="add_pair"&&s.sectionIndex===0)).toBeTruthy();
 await link(p);await run(p,"Actual s1 = 15");await geometry(p,"6.7 mixed");await finish(p);
 await choose(p,"calculate.c");const good=await source(p).inputValue();
 await fillSource(p,good.replaceAll("add_pair","add_missing"));await assemble(p,3);
 await p.locator("#project-link").click();await waitStatus(p,"Error");
 await expect(p.locator("#diagnostic-lines")).toContainText("add_missing");
 await expect(elfView(p)).toBeHidden();await expect(p.locator("#chapter-live-step")).toBeHidden();
 await fillSource(p,good);await run(p,"Actual s1 = 15");await finish(p);
 await selectDraft(p,"countedLoop");
 await expect(picker(p).locator("option")).toHaveText(["start.s","counted.c","user.ld"]);
 await run(p,"Actual s1 = 12");await geometry(p,"6.7 counted");await finish(p);
 await selectDraft(p,"saturationPolicy");
 await expect(picker(p).locator("option")).toHaveText(["start.s","policy.c","user.ld"]);
 await run(p,"s1 = 18446744073709551615","s4 = 18446744073709551615");await geometry(p,"6.7 saturation");await finish(p);
 await choose(p,"start.s");const caller=await source(p).inputValue();
 await fillSource(p,caller.replace("li s2,0xffffffffffffffff","li s2,7").replace("li s3,1","li s3,3"));
 await run(p,"s1 = 10","s4 = 8");await finish(p);
 console.log("VI_67",JSON.stringify({mixed:15,counted:12,saturated:"18446744073709551615",fresh:[10,8]}));
});

test("6.8 exact visible edit/export/reimport rebuild and actual binary identity",async({page:p})=>{
 test.setTimeout(180000);
 const files=["start.s","calculate.c","add.s","user.ld"];
 await open(p,"rebuild-exported-source",files,"exercise");
 await run(p,"Actual s1 = 18");await geometry(p,"6.8 exercise");await finish(p);
 await choose(p,"user.ld");await fillSource(p,(await source(p).inputValue())+"\n/* explicit visible replay edit */\n");
 const expected={};for(const name of files){await choose(p,name);expected[name]=await source(p).inputValue();}
 const assembled=await assemble(p,3);await assertFileIdentity(assembled,expected);
 const elf=await link(p);await elfDownload(p,elf.sha256);
 const zip=await archive(p),selected=await currentProject(p,"exercise");
 const exported=await readProjectArchive(new Blob([await readFile(zip)]),selected);
 expect({...exported.files}).toEqual(expected);expect(exported.buildOptions).toEqual(selected.buildOptions);
 await evidenceZip(p,expected,assembled,elf,exported.buildOptions);
 await choose(p,"calculate.c");await fillSource(p,expected["calculate.c"].replace("+5","+3"));
 await expect(elfView(p)).toBeHidden();
 await p.locator("#project-import-input").setInputFiles(zip);await expect(p.locator("#project-import-status")).toContainText("Build options imported");
 await choose(p,"calculate.c",expected["calculate.c"]);await choose(p,"user.ld",expected["user.ld"]);
 const imported=await assemble(p,3);await assertFileIdentity(imported,expected);expect(capture(imported)).toEqual(capture(assembled));
 const replay=await link(p);expect(replay.sha256).toBe(elf.sha256);
 await run(p,"Actual s1 = 18");await finish(p);
 console.log("VI_68",JSON.stringify({objects:capture(assembled),source:assembled.files,options:exported.buildOptions,elf:elf.sha256}));
});

async function activityGuidance(p,key,taskText,columns,rows){
 const section=p.locator("#chapter-"+key);
 await expect(section.locator("p").first()).toContainText(taskText);
 await expect(section.locator("thead th")).toHaveText(columns);
 await expect(section.locator("tbody td code")).toHaveText(rows.flat());
 await selectDraft(p,key);
 await expect(p.locator("#chapter-active-task")).toBeVisible();
 await expect(p.locator("#chapter-active-task")).toContainText(taskText);
 await expect(p.locator("#chapter-active-cases")).toContainText(columns.join(" → "));
 for(const [input,expected] of rows)await expect(p.locator("#chapter-active-cases")).toContainText(input+" → "+expected);
}

test("6.2 selected repair drafts teach doubling, separate triple teaches tripling",async({page:p})=>{
 test.setTimeout(240000);
 await open(p,"object-unresolved-symbols",["start.s","double.s","user.ld"]);
 const doubled=[["5","10"],["-2","-4"],["0","0"],["9","18"]];
 for(const [key,file,oldText,newText,instruction] of [
  ["missing","start.s","call double_missing","call double_value","Change call double_missing to call double_value"],
  ["exercise","start.s","call multiply_value","call double_value","Change call multiply_value to call double_value"],
  ["local","double.s","double_value:",".globl double_value\ndouble_value:","Restore .globl double_value in double.s"]
 ]){
  await activityGuidance(p,key,instruction,["Input","Repaired double s1"],doubled);
  await expect(p.locator("#chapter-active-task")).toContainText("no current executable until a real link succeeds");
  await choose(p,"double.s");
  await expect(source(p)).toHaveValue(/add a0,a0,a0/);
  await choose(p,file);const broken=await source(p).inputValue();
  expect(broken).toContain(oldText);
  await assemble(p,2);
  await p.locator("#project-link").click();await waitStatus(p,"Error");
  await expect(elfView(p)).toBeHidden();
  await expect(p.locator("#chapter-live-step")).toBeHidden();
  await fillSource(p,broken.replace(oldText,newText));
  await choose(p,"start.s");
  await fillSource(p,(await source(p).inputValue()).replace("input: .dword 21","input: .dword 5"));
  await run(p,"Actual s1 = 10");await finish(p);
 }
 await activityGuidance(p,"triple","Change the visible input in start-triple.s",["Input","Triple s1"],[["5","15"],["-2","-6"],["0","0"],["9","27"]]);
 await expect(picker(p).locator("option")).toHaveText(["start-triple.s","triple.s","user.ld"]);
 await choose(p,"start-triple.s");await expect(source(p)).toHaveValue(/input: .dword 5/);
 await choose(p,"triple.s");await expect(source(p)).toHaveValue(/triple_value:/);
 await run(p,"Actual s1 = 15");await finish(p);
});

test("6.4 source norelax activity teaches increment and actual eight-byte call",async({page:p})=>{
 test.setTimeout(180000);
 await open(p,"linker-relaxation",["start.s","increment.s","user.ld"]);
 await activityGuidance(p,"exercise","supplies the decrement",["Input","Expected s1 both builds"],[["0","-1"],["1","0"],["-3","-4"],["2147483647","2147483646"],["-2147483648","-2147483649"]]);
 await choose(p,"increment.s");await expect(source(p)).toHaveValue(/addi a0,a0,-1/);
 await activityGuidance(p,"sourceNoRelax","start.s uses .option norelax and increment.s adds one",["Input","Expected s1"],[["0","1"],["1","2"],["-3","-2"],["2147483647","2147483648"],["-2147483648","-2147483647"]]);
 await choose(p,"increment.s");await expect(source(p)).toHaveValue(/addi a0,a0,1/);
 await choose(p,"start.s");const original=await source(p).inputValue();
 expect(original).toContain(".option norelax");
 await fillSource(p,original.replace("li a0,7","li a0,0"));
 const assembled=await assemble(p,2),relocations=assembled.objects.find(o=>o.name==="start.o").relocations;
 expect(relocations.some(r=>r.typeName.includes("CALL"))).toBeTruthy();
 expect(relocations.some(r=>r.type===51)).toBeFalsy();
 await openDetails(p,"project-build-details");await p.locator("#project-linker-relax").check();
 const elf=await link(p);
 expect(capture(await raw(p,"assembly"))).toEqual(capture(assembled));
 expect(sym(elf,"return_here")-sym(elf,"call_site")).toBe(8n);
 await expect(elfView(p)).toContainText("linked span 8 bytes");
 await run(p,"Actual s1 = 1");await finish(p);
});
