import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {fillSource,openTools} from "../browser/editor-helpers.js";
import {setTheme} from "../browser/theme-control.js";
import {readProjectArchive} from "../../site/course/project-workspace.js";
const route="/lessons/directives-sections-symbols/",second="/lessons/object-unresolved-symbols/";
const body=p=>p.locator("#project-assembly-records");
const summary=p=>p.locator("#project-build-summary");
const current=p=>p.locator("[data-live-step=destination]");
async function open(p,path=route){
 await p.goto(path);await expect(p.locator("#project-file-picker")).toBeVisible();
 await expect(p.locator("#project-file-picker option")).toHaveText(["start.s","double.s","user.ld"]);
}

async function initialActions(p){
 await expect(p.locator(".reference-first-action")).toContainText("Assemble objects only. Find double_value in start.o (undefined) and double.o (defined).");
 const a=await p.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect(),e=r("#source-editor"),b=r(".build-toolbar"),a=r("#project-assemble"),l=r("#project-link"),run=r("#run");
  return {scroll:scrollY,gap:b.top-e.bottom,assembleTop:a.top,assembleBottom:a.bottom,linkBottom:l.bottom,runBottom:run.bottom,height:innerHeight,visibleEditor:e.height,overflow:document.documentElement.scrollWidth-innerWidth};
 });
 console.log("VI_INITIAL_ACTIONS",JSON.stringify(a));expect(a.scroll).toBe(0);expect(a.gap).toBe(0);
 expect(a.assembleTop).toBeGreaterThanOrEqual(0);expect(a.assembleBottom).toBeLessThanOrEqual(a.height);
 expect(a.linkBottom).toBeLessThanOrEqual(a.height);expect(a.runBottom).toBeLessThanOrEqual(a.height);
 expect(a.overflow).toBe(0);expect(a.visibleEditor).toBeGreaterThanOrEqual(150);
}
async function compactObjects(p,missing=false){
 const c=p.locator("#project-object-summary");
 await expect(c).toBeVisible();
 const raw=await body(p).textContent(),meta=JSON.parse(raw.split("Full records\n\n")[1]);
 for(const o of meta.objects){
  const row=c.locator(".project-artifact-row").filter({has:p.getByRole("heading",{name:o.name+" · ET_REL (relocatable object)",exact:true})});
  await expect(row).toBeVisible();
  for(const section of o.sections.filter(s=>s.name&&(BigInt(s.flags)&2n)!==0n))
   await expect(row).toContainText(section.name+" · "+(section.type===8?"NOBITS":section.type===1?"PROGBITS":"type "+section.type)+" · "+section.size+" B");
  const name=missing&&o.name==="start.o"?"double_missing":"double_value";
  const symbol=o.symbols.find(s=>s.name===name);
  expect(symbol).toBeTruthy();
  await expect(row).toContainText(name+" · "+(symbol.sectionIndex===0?"undefined":"defined ("+symbol.sectionName+")")+" · "+(symbol.binding===1?"global":"local"));
  for(const r of o.relocations.filter(r=>r.symbol.name===name))await expect(row).toContainText(r.typeName+" · "+r.section+" + "+r.offset+" → "+name);
 }
 await expect(c).not.toContainText("SHA-256");
 await expect(p.locator("#project-assembly-artifacts")).not.toHaveAttribute("open","");
}
async function compactElf(p){
 const raw=await p.locator("#project-linked-records").textContent(),meta=JSON.parse(raw.split("Full records\n")[1]);
 const c=p.locator("#project-elf-summary");
 const hex=n=>"0x"+BigInt(n).toString(16).padStart(16,"0");
 await expect(c).toContainText("ET_EXEC (executable) · entry "+hex(meta.entry));
 for(const s of meta.sections.filter(s=>s.name&&(BigInt(s.flags)&2n)!==0n))
  await expect(c).toContainText(s.name+" · "+(s.type===8?"NOBITS":s.type===1?"PROGBITS":"type "+s.type)+" · "+s.size+" B · linked address "+hex(s.address));
 await expect(c).not.toContainText("SHA-256");
}

async function details(p){const d=p.locator("#project-build-details");if(!(await d.evaluate(e=>e.open)))await d.locator(":scope > summary").click();}
async function choose(p,name){await p.locator("#project-file-picker").selectOption(name);await expect(p.locator("#source-heading")).toHaveText(name);}
async function assemble(p){await p.locator("#project-assemble").click();await expect(p.locator("#state-badge")).toHaveText("Assembled",{timeout:60000});await expect(summary(p)).toContainText("2 actual assembled objects · no linked executable");await expect(p.locator("#project-linked-artifacts")).toBeHidden();await expect(p.locator("#chapter-live-step")).toBeHidden();}
async function linked(p){await p.locator("#project-link").click();await expect(p.locator("#state-badge")).toHaveText("Linked",{timeout:60000});await expect(summary(p)).toContainText("linked ELF");await expect(p.locator("#project-linked-artifacts")).toBeVisible();await expect(p.locator("#chapter-live-step")).toBeHidden();}
async function run(p,value){await p.locator("#run").click();await expect(p.locator("#state-badge")).toHaveText("Paused",{timeout:60000});await expect(current(p)).toContainText("Actual s1 = "+value);}
async function finish(p){await p.locator("#continue").click();await expect(p.locator("#state-badge")).toHaveText("Finished",{timeout:60000});}
const hashes=async p=>(await body(p).textContent()).match(/SHA-256 [0-9a-f]{64}/g);
test("6.1 real prelink and linked identities, options, exact ZIP, actual result and stale clearing",async({page:p},info)=>{
 test.setTimeout(240000);
 await p.setViewportSize({width:360,height:800});await open(p);
 await initialActions(p);
 await p.screenshot({path:".artifacts/vi-6-1-360-initial.png"});await choose(p,"user.ld");
 const script=await readFile(new URL("../../site/course/user.ld",import.meta.url),"utf8");
 await expect(p.locator("#source")).toHaveValue(script);
 const editedScript=script+"\n/* visible linker edit */\n";await fillSource(p,editedScript);
 await assemble(p);
 await expect(body(p)).toContainText("start.o");await expect(body(p)).toContainText("double.o");
 await expect(body(p)).toContainText("NOBITS (no initialized bytes)");
 await expect(body(p)).toContainText("double_value · binding 1 · undefined");
 const first=await hashes(p);expect(first).toHaveLength(5);
 await compactObjects(p);await p.locator("#project-object-summary").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vi-6-1-360-objects.png"});
 await p.locator("#project-assembly-artifacts > summary").click();await expect(body(p)).toBeVisible();await expect(body(p)).toContainText("SHA-256");await p.locator("#project-assembly-artifacts > summary").click();
 await linked(p);await expect(p.locator("#project-linked-records")).toContainText("ELF type 2");
 expect(await hashes(p)).toEqual(first);
 await compactElf(p);await p.locator("#project-elf-summary").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vi-6-1-360-elf.png"});
 await p.locator("#project-linked-artifacts > summary").click();await expect(p.locator("#project-linked-records")).toBeVisible();await expect(p.locator("#project-linked-records")).toContainText("SHA-256");await p.locator("#project-linked-artifacts > summary").click();
 const expectedElf=(await p.locator("#project-linked-records").textContent()).match(/SHA-256 ([a-f0-9]{64})/)[1];
 await openTools(p,"program");const elfPending=p.waitForEvent("download");await p.locator("#download-elf").click();
 expect(createHash("sha256").update(await readFile(await (await elfPending).path())).digest("hex")).toBe(expectedElf);
 await details(p);await p.locator("#project-linker-relax").check();await expect(summary(p)).toContainText("earlier artifacts are not current");
 await expect(p.locator("#project-link")).toHaveText("Relink captured objects");
 await linked(p);expect(await hashes(p)).toEqual(first);
 await choose(p,"start.s");await run(p,42);await finish(p);
 const pending=p.waitForEvent("download");await p.locator("#download").click();const archive=await (await pending).path();
 const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
 const imported=await readProjectArchive(new Blob([await readFile(archive)]),selected);
 expect(imported.files["user.ld"]).toBe(editedScript);expect(imported.buildOptions.linkerRelax).toBe(true);
 await p.locator("#project-linker-relax").uncheck();await p.locator("#project-import-input").setInputFiles(archive);
 await expect(p.locator("#project-import-status")).toContainText("Build options imported");await expect(p.locator("#project-linker-relax")).toBeChecked();
 await choose(p,"start.s");const original=await p.locator("#source").inputValue();await fillSource(p,original.replace(".dword 21",".dword 5"));
 await expect(p.locator("#project-assembly-artifacts")).toBeHidden();await expect(p.locator("#project-linked-artifacts")).toBeHidden();
 await run(p,10);await expect(p.locator("#project-result-detail")).toBeVisible();await expect(p.locator("#project-artifact-result")).toBeHidden();await p.locator("#project-result-detail > summary").click();await expect(p.locator("#project-artifact-result")).toContainText("Actual s1 = 10");await p.locator("#project-result-detail > summary").click();await finish(p);
 console.log("VI_ARTIFACT",JSON.stringify({first,options:imported.buildOptions,editedResult:10}));
});
test("6.2 actual object inspection and linked result across reference viewport/theme matrix",async({page:p},info)=>{
 test.setTimeout(360000);
 for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  await p.setViewportSize({width,height});await open(p,second);await setTheme(p,theme);
  await expect(p.locator("#source-editor")).toBeVisible();await expect(p.locator("#run")).toHaveText("Run to result");
  expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const initial=await p.evaluate(()=>{let a=document.querySelector("#source-editor").getBoundingClientRect(),r=document.querySelector("#run").getBoundingClientRect();return {editorTop:a.top,editorBottom:a.bottom,runBottom:r.bottom,height:innerHeight};});
  console.log("VI_INITIAL_GEOMETRY",JSON.stringify({width,theme,initial}));
  expect(initial.runBottom).toBeLessThanOrEqual(height);
  await p.screenshot({path:".artifacts/vi-6-2-"+width+"-"+theme+"-initial.png"});
  await initialActions(p);await assemble(p);await compactObjects(p);await expect(body(p)).toContainText("double_value · binding 1 · undefined");
  await expect(body(p)).toContainText("R_RISCV_CALL");await linked(p);await compactElf(p);
  await run(p,42);
  const geometry=await p.evaluate(()=>{let a=document.querySelector("#source-editor").getBoundingClientRect(),b=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("[data-live-step=destination]").getBoundingClientRect();return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,editorBottom:a.bottom,toolbarTop:b.top,resultTop:r.top,resultBottom:r.bottom};});
  expect(geometry.overflow).toBe(0);expect(geometry.resultBottom).toBeLessThanOrEqual(height);
  console.log("VI_GEOMETRY",JSON.stringify({width,theme,geometry}));
  await p.screenshot({path:".artifacts/vi-6-2-"+width+"-"+theme+"-result.png"});await finish(p);
 }
});
test("6.2 actual undefined-symbol link diagnostic and current source repair",async({page:p})=>{
 test.setTimeout(180000);await p.setViewportSize({width:360,height:800});await open(p,second);await initialActions(p);await choose(p,"start.s");
 const original=await p.locator("#source").inputValue();await fillSource(p,original.replace("call double_value","call double_missing"));
 await assemble(p);await compactObjects(p,true);await expect(body(p)).toContainText("double_missing · binding 1 · undefined");await p.locator("#project-object-summary").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vi-6-2-360-missing-objects.png"});
 await p.locator("#project-link").click();await expect(p.locator("#state-badge")).toHaveText("Error",{timeout:60000});
 await expect(p.locator("#diagnostic-lines")).toContainText("double_missing");await p.locator("#diagnostic-lines").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vi-6-2-360-link-error.png"});
 await expect(p.locator("#project-linked-artifacts")).toBeHidden();await expect(p.locator("#chapter-live-step")).toBeHidden();
 await fillSource(p,original);await assemble(p);await compactObjects(p);await linked(p);await compactElf(p);await run(p,42);await p.screenshot({path:".artifacts/vi-6-2-360-repaired.png"});await finish(p);
 await choose(p,"double.s");const correct=await p.locator("#source").inputValue();
 await fillSource(p,correct.replace("add a0,a0,a0","not_an_instruction a0"));await choose(p,"start.s");
 await p.locator("#project-assemble").click();await expect(p.locator("#state-badge")).toHaveText("Error",{timeout:60000});
 await expect(p.locator("#diagnostic-lines")).toContainText("double.s");
 const link=p.locator("#diagnostic-lines .diagnostic-link").filter({hasText:"double.s"}).first();
 await expect(link).toBeVisible();await link.click();await expect(p.locator("#project-file-picker")).toHaveValue("double.s");
 await fillSource(p,correct);await run(p,42);await finish(p);
});
test("6.1 linked scratch label and actual before/after data watch",async({page:p})=>{
 test.setTimeout(180000);await open(p);await p.locator("#debug").click();await expect(p.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
 await expect(current(p)).toContainText("double_value entry");
 const artifacts=p.locator("#project-artifacts");await artifacts.locator(":scope > summary").click();
 const text=await p.locator("#project-objects").textContent();
 const labels=Object.fromEntries(text.split("Current linked data labels (addresses, not declared extent)\n")[1].trim().split("\n").map(row=>{const [name,address]=row.split(" · ");return [name,BigInt(address)];}));
 const offset=Number(labels.scratch-labels["Program memory base"]);expect(Number.isSafeInteger(offset)).toBeTruthy();
 await openTools(p,"debugger");await p.locator("#debug-memory-base").selectOption("lesson_data");
 await p.locator("#debug-memory-offset").fill(String(offset));await p.locator("#debug-memory-width").selectOption("8");await p.locator("#debug-memory-add").click();
 const card=p.locator("#debug-memory-watches .debug-watch-card").last();await expect(card).toContainText("signed 0");
 await p.screenshot({path:".artifacts/vi-6-1-scratch-before.png"});
 await p.locator("#continue").click();await expect(current(p)).toContainText("double_value return",{timeout:60000});
 await p.locator("#continue").click();await expect(current(p)).toContainText("Actual s1 = 42",{timeout:60000});
 await expect(card).toContainText("signed 42");await p.screenshot({path:".artifacts/vi-6-1-scratch-after.png"});
 console.log("VI_SCRATCH",JSON.stringify({address:labels.scratch.toString(),base:labels["Program memory base"].toString(),offset,actual:await card.textContent()}));
 await finish(p);
});
