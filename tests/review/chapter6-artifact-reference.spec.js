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
 const runBottom=(await p.locator("#run").boundingBox()).y+(await p.locator("#run").boundingBox()).height;
 expect(runBottom).toBeLessThanOrEqual(800);console.log("VI_6_1_INITIAL_RUN",runBottom);
 await p.screenshot({path:".artifacts/vi-6-1-360-initial.png"});await details(p);await choose(p,"user.ld");
 const script=await readFile(new URL("../../site/course/user.ld",import.meta.url),"utf8");
 await expect(p.locator("#source")).toHaveValue(script);
 const editedScript=script+"\n/* visible linker edit */\n";await fillSource(p,editedScript);
 await assemble(p);
 await expect(body(p)).toContainText("start.o");await expect(body(p)).toContainText("double.o");
 await expect(body(p)).toContainText("NOBITS (no initialized bytes)");
 await expect(body(p)).toContainText("double_value · binding 1 · undefined");
 const first=await hashes(p);expect(first).toHaveLength(5);
 await p.locator("#project-assembly-artifacts > summary").click();await p.locator("#project-assembly-artifacts").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vi-6-1-360-objects.png"});
 await linked(p);await expect(p.locator("#project-linked-records")).toContainText("ELF type 2");
 expect(await hashes(p)).toEqual(first);
 await p.locator("#project-linked-artifacts > summary").click();await p.locator("#project-linked-artifacts").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vi-6-1-360-elf.png"});
 const expectedElf=(await p.locator("#project-linked-records").textContent()).match(/SHA-256 ([a-f0-9]{64})/)[1];
 await openTools(p,"program");const elfPending=p.waitForEvent("download");await p.locator("#download-elf").click();
 expect(createHash("sha256").update(await readFile(await (await elfPending).path())).digest("hex")).toBe(expectedElf);
 await p.locator("#project-linker-relax").check();await expect(summary(p)).toContainText("earlier artifacts are not current");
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
 await run(p,10);await finish(p);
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
  await details(p);await assemble(p);await expect(body(p)).toContainText("double_value · binding 1 · undefined");
  await expect(body(p)).toContainText("R_RISCV_CALL");await linked(p);
  await p.locator("#project-build-details > summary").click();await run(p,42);
  const geometry=await p.evaluate(()=>{let a=document.querySelector("#source-editor").getBoundingClientRect(),b=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("[data-live-step=destination]").getBoundingClientRect();return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,editorBottom:a.bottom,toolbarTop:b.top,resultTop:r.top,resultBottom:r.bottom};});
  expect(geometry.overflow).toBe(0);expect(geometry.resultBottom).toBeLessThanOrEqual(height);
  console.log("VI_GEOMETRY",JSON.stringify({width,theme,geometry}));
  await p.screenshot({path:".artifacts/vi-6-2-"+width+"-"+theme+"-result.png"});await finish(p);
 }
});
test("6.2 actual undefined-symbol link diagnostic and current source repair",async({page:p})=>{
 test.setTimeout(180000);await open(p,second);await details(p);await choose(p,"start.s");
 const original=await p.locator("#source").inputValue();await fillSource(p,original.replace("call double_value","call double_missing"));
 await assemble(p);await expect(body(p)).toContainText("double_missing · binding 1 · undefined");
 await p.locator("#project-link").click();await expect(p.locator("#state-badge")).toHaveText("Error",{timeout:60000});
 await expect(p.locator("#diagnostic-lines")).toContainText("double_missing");
 await expect(p.locator("#project-linked-artifacts")).toBeHidden();await expect(p.locator("#chapter-live-step")).toBeHidden();
 await fillSource(p,original);await run(p,42);await finish(p);
 await choose(p,"double.s");const correct=await p.locator("#source").inputValue();
 await fillSource(p,correct.replace("add a0,a0,a0","not_an_instruction a0"));await choose(p,"start.s");await details(p);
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
