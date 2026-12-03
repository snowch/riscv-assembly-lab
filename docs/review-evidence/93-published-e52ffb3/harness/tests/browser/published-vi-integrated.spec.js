// Complete visible learner projects only. Read actual worker artifact records,
// linked symbols and observed CPU registers. No fabricated execution data.
import { expect,test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fillSource,openTools } from "../browser/editor-helpers.js";
import { readProjectArchive } from "../../site/course/project-workspace.js";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const exactMain="e52ffb300c169a5a184581474775b1f81c344c99";
const releaseID=process.env.CHAPTER_SMOKE_RELEASE;
const expectedCatalogue=JSON.parse(await readFile("expected-catalogue.json","utf8"));
test.beforeEach(async({request})=>{
 const response=await request.get(publicBase+"release.json",{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe(exactMain);expect(manifest.id).toBe(releaseID);
 expect(await (await request.get(publicBase+"releases/"+releaseID+"/release.json")).json()).toEqual(manifest);
 expect(await (await request.get(publicBase+"course/catalog.json")).json()).toEqual(expectedCatalogue);
 console.log("VI_PUBLISHED",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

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
 await p.goto(publicBase+"lessons/"+id+"/");
 expect(await p.locator('meta[name="gpu-release"]').getAttribute("content")).toBe(releaseID);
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
 await run(p,"Actual s1 = 15");await p.screenshot({path:".artifacts/vi-published-triple-"+(await p.viewportSize()).width+".png"});await finish(p);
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
 await run(p,"Actual s1 = 1");await p.screenshot({path:".artifacts/vi-published-norelax-"+(await p.viewportSize()).width+".png"});await finish(p);
});
