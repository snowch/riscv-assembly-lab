// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {mkdir,readFile} from "node:fs/promises";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {chooseChapterBreakpoint} from "./chapter2-actions.js";
import {starter,sourceFor,worked,fresh} from "../fixtures/independent-loop-cases.js";

const route="/lessons/independent-loop-decode/";
const id=(page,name)=>page.locator("#"+name);
const current=page=>page.locator('[data-live-step="current"]');
const result=page=>page.locator('[data-live-step="destination"]');
const rows=page=>page.locator("#loop-trace-rows li");
const pc=async page=>BigInt((await current(page).textContent()).match(/PC (0x[0-9a-f]+)/)[1]);
const hex=n=>"0x"+n.toString(16);
async function pause(page){await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:45000});}
async function start(page){await page.getByRole("button",{name:"Start debugging",exact:true}).click();await pause(page);}
async function step(page){
 const prior=await id(page,"loop-decode-status").textContent();
 await id(page,"step").click();await pause(page);
 await expect(id(page,"loop-decode-status")).not.toHaveText(prior);
}
async function detail(page){
 await page.getByRole("link",{name:"Detailed actual observations",exact:true}).press("Enter");
 await expect(id(page,"number-observation")).toBeFocused();
}
async function workerState(page){
 const [worker]=page.workers().filter(w=>new URL(w.url()).pathname.endsWith("/course/worker.js"));
 return{worker,reading:await worker.evaluate(async()=>{
  const hash=await crypto.subtle.digest("SHA-256",built.elf);
  return{elf:[...new Uint8Array(hash)],source:built.program,pc:vm.read_pc().toString(),
   registers:Array.from({length:32},(_,i)=>vm.read_register(i).toString()),
   token,mode,pauseId,stepCount,breakpoints:selectedBreakpoints.map(String)};
 })};
}
const field=(page,key)=>page.locator('[data-loop-prediction="'+key+'"]');
async function predict(page,op,format,registers,immediate,next){
 await detail(page);
 await expect(id(page,"loop-decoded")).toBeHidden();
 await expect(id(page,"loop-reveal-decode")).toBeDisabled();
 await field(page,"operation").fill(op);await field(page,"format").selectOption(format);
 await field(page,"registers").fill(registers);await field(page,"immediate").fill(immediate);
 await field(page,"pc").fill(hex(next));
 await id(page,"loop-reveal-decode").press("Enter");
 await expect(id(page,"loop-decoded-operation")).toHaveText(op+" · "+format+" format");
 await expect(id(page,"loop-decoded-next")).toContainText(hex(next));
}
async function finish(page){await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:45000});}

const matrix=process.env.LOOP_VIEWPORT_MATRIX==="1";
const viewports=matrix?[[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
for(const viewport of viewports){
 const label=viewport?viewport.width+"-"+viewport.theme:"standard";
 test("3.9 actual faulty and repaired 13-step traces "+label,async({page},info)=>{
  test.skip(matrix&&info.project.name!=="desktop","Explicit viewport matrix");test.setTimeout(180000);
  if(viewport)await page.setViewportSize({width:viewport.width,height:viewport.height});
  await mkdir(".artifacts/loop",{recursive:true});
  const capture=name=>page.screenshot({path:".artifacts/loop/"+label+"-"+info.project.name+"-"+name+".png"});
  const crop=(name,locator)=>locator.screenshot({path:".artifacts/loop/"+label+"-"+info.project.name+"-"+name+".png"});
  await page.goto(route);if(viewport)await setTheme(page,viewport.theme);
  await expect(id(page,"source")).toHaveValue(starter);
  await expect(page.locator(".source-fold-placeholder")).toHaveCount(0);
  await expect(page.locator(".reference-introduction-copy")).toHaveText("This loop should add t1 to t2 exactly t0 times, starting at zero. One arithmetic instruction is wrong.");
  await expect(page.getByText("Start debugging at loop. Predict the next instruction’s effect, step, then compare the actual registers and PC. Trace one iteration and the final branch; repair and repeat.",{exact:true})).toBeVisible();
  const explanation=page.locator('[aria-labelledby="explanation-heading"] > p');
  await expect(explanation.nth(0)).toHaveText("Use counts from 0 to 20 and signed increments from −2048 to 2047. The loop may consume t0 but must preserve t1. At inspect_result, t0 must be zero and t2 must hold the low 64 bits of count × increment in the browser. With these bounded inputs the value also fits on Pico. Repair only the arithmetic instruction; do not replace the loop with multiplication.");
  await expect(explanation.nth(1)).toHaveText("Before consulting the decoder, predict each actual linked instruction’s operation, format, register fields, signed immediate (if any), destination (if any) and next PC. Record the actual register transitions and PCs in chronological order. Rebuild after your repair and repeat the trace.");
  await expect(explanation.nth(2)).toContainText("expected loop-region count is calculated as 4N+1");
  await expect(id(page,"loop-after-attempt")).toBeHidden();
  await page.evaluate(()=>scrollTo(0,0));
  const initial=await page.evaluate(()=>{
   const rect=selector=>document.querySelector(selector).getBoundingClientRect(),heading=rect(".editor-panel .panel-heading"),editor=rect("#source-editor"),action=rect(".build-toolbar");
   const lines=[...document.querySelectorAll(".cm-line")].filter(n=>{const r=n.getBoundingClientRect();return n.textContent.trim()&&r.top>=Math.max(editor.top,0)&&r.bottom<=Math.min(innerHeight,editor.bottom)}).length;
   const title=rect("h1"),contract=rect('[aria-labelledby="explanation-heading"]'),fresh=rect("#experiment");
   return {width:innerWidth,height:innerHeight,scrollY,header:heading.height,headingVisible:heading.top>=0&&heading.bottom<=innerHeight,editor:editor.height,editorTop:editor.top,sourceActionGap:action.top-editor.bottom,overflow:document.documentElement.scrollWidth-innerWidth,lines,titleVisible:title.top>=0&&title.bottom<=innerHeight,contractAfterEditor:contract.top>=editor.bottom&&contract.bottom<=fresh.top};
  });
  expect(initial.scrollY).toBe(0);expect(initial.header).toBeLessThanOrEqual(56);expect(initial.headingVisible).toBe(true);
  expect(initial.titleVisible).toBe(true);expect(initial.contractAfterEditor).toBe(true);
  expect(initial.lines).toBeGreaterThanOrEqual(initial.width===360?1:3);
  expect(Math.abs(initial.sourceActionGap)).toBeLessThanOrEqual(16);expect(initial.overflow).toBeLessThanOrEqual(0);
  await capture("initial");
  await start(page);
  const P=await pc(page);
  const before=await workerState(page),saved=await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
  await predict(page,"BEQ","B","rs1=x5, rs2=x0","16",P+4n);
  await expect(id(page,"loop-linked-current")).toContainText("0x00028863");
  await expect(id(page,"loop-decoded-fields")).toContainText("signed immediate 16");
  await capture("branch-prediction");await crop("branch-decode",id(page,"loop-decoded"));
  await id(page,"loop-clear-prediction").press("Enter");
  await expect(id(page,"loop-decoded")).toBeHidden();
  await expect(field(page,"operation")).toHaveValue("");
  await predict(page,"BEQ","B","rs1=x5, rs2=x0","16",P+4n);
  const after=await workerState(page);expect(after.worker).toBe(before.worker);expect(after.reading).toEqual(before.reading);
  expect(await page.evaluate(()=>window.riscvWorkbench.readingSnapshot())).toEqual(saved);
  await id(page,"loop-return-step").press("Enter");await expect(id(page,"step")).toBeFocused();
  await step(page);
  await expect(rows(page)).toHaveCount(1);
  await predict(page,"SUB","R","rd=x7, rs1=x7, rs2=x6","",P+8n);
  await expect(id(page,"loop-linked-current")).toContainText("0x406383b3");
  await expect(id(page,"loop-decoded-fields")).toContainText("0100000");
  await crop("faulty-decode",id(page,"loop-decoded"));
  await id(page,"loop-return-step").press("Enter");await step(page);
  await expect(rows(page).nth(1)).toContainText("t2: 0 → -4");
  await predict(page,"ADDI","I","rd=x5, rs1=x5","-1",P+12n);
  await expect(id(page,"loop-linked-current")).toContainText("0xfff28293");
  await expect(id(page,"loop-decoded-fields")).toContainText("signed immediate -1");
  await id(page,"loop-return-step").press("Enter");await step(page);
  await predict(page,"JAL","J","rd=x0","-12",P);
  await expect(id(page,"loop-linked-current")).toContainText("0xff5ff06f");
  await expect(id(page,"loop-decoded-fields")).toContainText("signed immediate -12");
  await id(page,"loop-return-step").press("Enter");await step(page);
  const faultyHeads=[[3,0],[2,-4],[1,-8],[0,-12]];
  for(let index=1;index<faultyHeads.length;index++){
   await expect(id(page,"loop-registers")).toContainText("t0 = "+faultyHeads[index][0]);
   await expect(id(page,"loop-registers")).toContainText("t2 = "+faultyHeads[index][1]);
   const count=faultyHeads[index][0]===0?1:4;
   for(let i=0;i<count;i++)await step(page);
  }
  await expect(rows(page)).toHaveCount(13);
  await expect(id(page,"loop-trace-count")).toHaveText("13 captured loop-region steps");
  await expect(result(page)).toContainText("t0 = 0 · t1 = 4 · t2 = -12 · x0 = 0");
  await expect(result(page)).toContainText("t2 = -12");
  expect(await pc(page)).toBe(P+16n);
  await page.getByRole("link",{name:"Actual trace",exact:true}).press("Enter");
  await expect(id(page,"loop-actual-trace")).toBeFocused();
  await capture("faulty-trace");await crop("faulty-rows",rows(page).first());
  await finish(page);await expect(id(page,"loop-decode-status")).toContainText("completed build");

  const repaired=sourceFor(worked,true);
  await fillSource(page,repaired);await expect(rows(page)).toHaveCount(0);
  await start(page);const newP=await pc(page);
  const repairedHeads=[[3,0],[2,4],[1,8],[0,12]];
  for(const [count,sum] of repairedHeads){
   await expect(id(page,"loop-registers")).toContainText("t0 = "+count);
   await expect(id(page,"loop-registers")).toContainText("t2 = "+sum);
   await step(page);
   if(count){if(count===3){
      await predict(page,"ADD","R","rd=x7, rs1=x7, rs2=x6","",newP+8n);
      await expect(id(page,"loop-linked-current")).toContainText("0x006383b3");
      await crop("repaired-decode",id(page,"loop-decoded"));
      await id(page,"loop-return-step").press("Enter");
    }
    await step(page);await step(page);await step(page);
   }
  }
  expect(await pc(page)).toBe(newP+16n);
  await expect(rows(page)).toHaveCount(13);
  await expect(result(page)).toContainText("t0 = 0 · t1 = 4 · t2 = 12 · x0 = 0");
  await capture("repaired-result");
  const geometry=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect();
   return{sourceActionGap:rect(".build-toolbar").top-rect("#source-editor").bottom,
    feedbackGap:rect("#chapter-live-step").top-rect(".build-toolbar").bottom,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);
  expect(geometry.overflow).toBeLessThanOrEqual(0);
  await page.getByRole("link",{name:"Actual trace",exact:true}).press("Enter");await capture("repaired-trace");
  await crop("repaired-rows",rows(page).nth(1));
  console.log("LOOP",JSON.stringify({label,initial,geometry,loop:hex(newP),faultyHeads,repairedHeads,faulty:13,repaired:13,result:12}));
 });
}

test("3.9 actual Continue gaps, fresh results, diagnostics and independent drafts",async({page})=>{
 test.setTimeout(180000);await page.goto(route);
 await fillSource(page,sourceFor(worked,true));await start(page);
 await id(page,"continue").click();await pause(page);
 await expect(rows(page)).toHaveCount(1);await expect(rows(page).first()).toHaveAttribute("data-trace-kind","gap");
 await expect(id(page,"loop-trace-count")).toHaveText("0 captured loop-region steps · 1 unobserved interval");
 await id(page,"stop").click();
 for(const sample of fresh){
  await fillSource(page,sourceFor(sample,true));await chooseChapterBreakpoint(page,"chapter-breakpoint");
  await start(page);
  await expect(result(page)).toContainText("t0 = 0 · t1 = "+sample.increment+" · t2 = "+sample.product+" · x0 = 0");
  await expect(rows(page)).toHaveCount(0);await finish(page);
 }
 const source=sourceFor(fresh[2],true);await fillSource(page,source);
 const download=page.waitForEvent("download");await page.getByRole("button",{name:"Download code",exact:true}).click();
 expect(await readFile(await(await download).path(),"utf8")).toBe(source);
 await fillSource(page,source.replace("addi t1,x0,5","addi t1,x0,2048"));await page.getByRole("button",{name:"Start debugging",exact:true}).click();
 await expect(id(page,"state-badge")).toHaveText("Error",{timeout:45000});
 await expect(id(page,"loop-prediction")).toBeHidden();await expect(rows(page)).toHaveCount(0);
 await fillSource(page,source);await start(page);await expect(result(page)).toContainText("t2 = 20");await finish(page);
 await page.locator('[data-chapter-draft="reference"]').first().click();
 await expect(id(page,"source")).toHaveValue(sourceFor(worked,true));
 await page.locator('[data-chapter-draft="blank"]').first().click();await expect(id(page,"source")).toHaveValue("");
 await page.locator('[data-chapter-draft="explore"]').first().click();await expect(id(page,"source")).toHaveValue(source);
});
