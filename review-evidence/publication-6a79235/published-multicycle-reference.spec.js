// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {mkdir,readFile} from "node:fs/promises";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {multicycleStarter as starter,sourceFor,worked,multicycleFresh} from "../fixtures/datapath-cases.js";


const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("6a79235a3201afebf4a8d0a53506896dd5f84717");
 expect(manifest.id).toBe("9d62b368dc0fd1932528006dae94ba631c3faa1f2448650620f445195b7ea41a");
 expect(manifest.files).toHaveLength(371);
 console.log("PUBLISHED_CHAPTER3_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

const route="/lessons/multi-cycle-execution/";
const id=(page,name)=>page.locator("#"+name);
const current=page=>page.locator('[data-live-step="current"]');
const result=page=>page.locator('[data-live-step="destination"]');
const pc=async page=>BigInt((await current(page).textContent()).match(/PC (0x[0-9a-f]+)/)[1]);
const hex=value=>"0x"+value.toString(16);
const latch=(page,key)=>page.locator('[data-cycle-latch="'+key+'"]');
async function paused(page){await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:45000});}
async function start(page){
 await page.getByRole("button",{name:"Start debugging",exact:true}).click();await paused(page);
}
async function step(page){
 const prior=await current(page).textContent();
 await id(page,"step").click();await paused(page);
 await expect(current(page)).not.toHaveText(prior);
}
async function detail(page){
 await page.getByRole("link",{name:"Detailed actual observations",exact:true}).press("Enter");
 await expect(id(page,"number-observation")).toBeFocused();
}
async function workerState(page){
 const [worker]=page.workers().filter(w=>new URL(w.url()).pathname.endsWith("/course/worker.js"));
 expect(worker).toBeTruthy();
 return {worker,reading:await worker.evaluate(async()=>{
  const hash=await crypto.subtle.digest("SHA-256",built.elf);
  return {elf:[...new Uint8Array(hash)],source:built.program,pc:vm.read_pc().toString(),
   registers:Array.from({length:32},(_,i)=>vm.read_register(i).toString()),
   token,mode,pauseId,stepCount,breakpoints:selectedBreakpoints.map(String)};
 })};
}
async function period(page,index,count){
 await page.locator("[data-fetch-stage]:visible").nth(index-1).press("Enter");
 await expect(id(page,"fetch-stage-count")).toHaveText("Model period "+index+" of "+count);
}
async function verifyUnchanged(page,before,snapshot){
 const after=await workerState(page);
 expect(after.worker).toBe(before.worker);expect(after.reading).toEqual(before.reading);
 expect(await page.evaluate(()=>window.riscvWorkbench.readingSnapshot())).toEqual(snapshot);
}
async function returnStep(page){
 await id(page,"fetch-return-step").press("Enter");
 await expect(id(page,"step")).toBeFocused();await step(page);
}
const matrix=process.env.MULTICYCLE_VIEWPORT_MATRIX==="1";
const viewports=matrix?[[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
for(const viewport of viewports){
 const label=viewport?viewport.width+"-"+viewport.theme:"standard";
 test("3.8 actual ADD, LD and branch with conceptual periods "+label,async({page},info)=>{
  test.skip(matrix&&info.project.name!=="desktop","Explicit viewport matrix");
  test.setTimeout(150000);
  if(viewport)await page.setViewportSize({width:viewport.width,height:viewport.height});
  await mkdir(".artifacts/multicycle",{recursive:true});
  const capture=name=>page.screenshot({path:".artifacts/multicycle/"+label+"-"+info.project.name+"-"+name+".png"});
  const crop=(name,locator)=>locator.screenshot({path:".artifacts/multicycle/"+label+"-"+info.project.name+"-"+name+".png"});
  await page.goto(publicURL(route));
  if(viewport)await setTheme(page,viewport.theme);
  await expect(id(page,"source")).toHaveValue(starter);
  await start(page);const P=await pc(page);
  await detail(page);
  const before=await workerState(page),snapshot=await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
  await expect(id(page,"fetch-stage-count")).toHaveText("Model period 1 of 4");
  await period(page,3,4);
  await expect(latch(page,"aluResult")).toContainText("12");
  await expect(id(page,"cycle-commit")).toContainText("No destination write yet");
  await expect(id(page,"fetch-stage-content")).toContainText("Actual machine still paused at "+hex(P));
  await capture("add-partial");await crop("add-latches",page.locator(".fetch-stage-detail"));
  await id(page,"fetch-prev").press("Enter");
  await expect(latch(page,"aluResult")).toHaveText("Not latched");
  await id(page,"fetch-reset").press("Enter");
  await expect(latch(page,"a")).toHaveText("Not latched");
  await period(page,4,4);
  await expect(id(page,"cycle-commit")).toContainText("t3 = 12");
  await expect(id(page,"cycle-commit")).toContainText(hex(P+4n));
  await capture("add-commit");
  await page.locator(".model-timing summary").click();
  await id(page,"single-period").fill("12");await id(page,"multi-period").fill("2.5");
  await expect(id(page,"model-time")).toContainText("36 ns");
  await expect(id(page,"model-time")).toContainText("30 ns");
  await id(page,"multi-period").fill("4");await expect(id(page,"model-time")).toContainText("48 ns");
  await verifyUnchanged(page,before,snapshot);await returnStep(page);
  expect(await pc(page)).toBe(P+4n);
  await expect(result(page)).toContainText("Actual t3 = 12");
  await capture("actual-add");

  await detail(page);
  const load=await workerState(page),loadSnapshot=await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
  await period(page,3,5);
  await expect(latch(page,"aluResult")).toContainText("(0x");
  await expect(latch(page,"memoryData")).toHaveText("Not latched");
  await crop("load-address-latch",page.locator(".fetch-stage-detail"));
  await period(page,4,5);
  await expect(latch(page,"memoryData")).toContainText("12");
  await expect(id(page,"cycle-commit")).toContainText("No destination write yet");
  await capture("load-partial");await crop("load-data-latch",page.locator(".fetch-stage-detail"));
  await period(page,5,5);await expect(id(page,"cycle-commit")).toContainText("t4 = 12");
  await verifyUnchanged(page,load,loadSnapshot);await returnStep(page);
  expect(await pc(page)).toBe(P+8n);await expect(result(page)).toContainText("Actual t4 = 12");
  await capture("actual-load");

  async function branch(taken,branchPC) {
   await detail(page);const branchState=await workerState(page),branchSnapshot=await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
   await period(page,2,3);await expect(id(page,"cycle-commit")).toContainText("No destination write yet");
   await period(page,3,3);
   await expect(id(page,"cycle-note")).toContainText(taken?"Operands are equal":"Operands differ");
   await expect(id(page,"cycle-note")).toContainText("Target "+hex(branchPC+12n)+", fall-through "+hex(branchPC+4n));
   await expect(id(page,"cycle-commit")).toContainText(hex(branchPC+(taken?12n:4n)));
   await expect(id(page,"cycle-commit")).toContainText("No integer register write");
   await capture(taken?"branch-taken-model":"branch-fallthrough-model");
   await crop(taken?"branch-taken-latches":"branch-fallthrough-latches",page.locator(".fetch-stage-detail"));
   await verifyUnchanged(page,branchState,branchSnapshot);await returnStep(page);
   expect(await pc(page)).toBe(branchPC+(taken?12n:4n));
   await expect(result(page)).toContainText("No integer register changed");
   await expect(id(page,"fetch-model")).toBeHidden();
   await capture(taken?"actual-taken":"actual-fallthrough");
  }
  await branch(true,P+8n);await step(page);
  await expect(result(page)).toContainText("Actual t5 = 1");
  await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:45000});
  await fillSource(page,sourceFor(worked[1]));await start(page);const newPC=await pc(page);
  await step(page);await step(page);await branch(false,newPC+8n);await step(page);
  await expect(result(page)).toContainText("t5: 77 → 0");await step(page);
  await expect(result(page)).toContainText("Actual t5 = 0");
  const geometry=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect();
   return{sourceActionGap:rect(".build-toolbar").top-rect("#source-editor").bottom,
    feedbackGap:rect("#chapter-live-step").top-rect(".build-toolbar").bottom,
    overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);
  expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);
  expect(geometry.overflow).toBeLessThanOrEqual(0);
  console.log("MULTICYCLE",JSON.stringify({label,geometry,actualPC:(await pc(page)).toString(),modelCount:[4,5,3],pauseBefore:before.reading.pauseId}));
 });
}

test("3.8 unknown edited memory, actual BNE drafts and source recovery",async({page})=>{
 test.setTimeout(120000);await page.goto(publicURL(route));
 const changed=starter.replace("ld t4,8(t0)","addi t6,x0,42\n    sd t6,8(t0)\n    ld t4,8(t0)");
 await fillSource(page,changed);await start(page);await step(page);await step(page);await step(page);
 await detail(page);await period(page,4,5);
 await expect(latch(page,"memoryData")).toHaveText("Unknown");await period(page,5,5);
 await returnStep(page);await expect(result(page)).toContainText("Actual t4 = 42");
 await id(page,"stop").click();
 await page.locator('[data-chapter-draft="exercise"]').first().click();
 const source=sourceFor(multicycleFresh[1],"bne");
 await fillSource(page,source);await start(page);await step(page);await step(page);await detail(page);await period(page,3,3);
 await returnStep(page);await step(page);await expect(result(page)).toContainText("Actual t5 = 1");
 const download=page.waitForEvent("download");await page.getByRole("button",{name:"Download code",exact:true}).click();
 expect(await readFile(await(await download).path(),"utf8")).toBe(source);
 await fillSource(page,source.replace("ld t4,8(t0)","ld t4,8(not_a_register)"));
 await expect(id(page,"fetch-live")).toBeHidden();
 await page.getByRole("button",{name:"Start debugging",exact:true}).click();
 await expect(id(page,"state-badge")).toHaveText("Error",{timeout:45000});
 await fillSource(page,source);await start(page);await id(page,"stop").click();
 await page.locator('[data-chapter-draft="explore"]').first().click();
 await expect(id(page,"source")).toHaveValue(changed);
});
