// Copyright © 2026 Christopher Snow
// Real current-source evidence for the coherent Chapter II reference reuse.
import { expect,test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {fillSource,openTools} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
const base=process.env.CHAPTER_SMOKE_BASE;
const mergedCommit="f58a0cec68e8a27573f7d2e60c82dd5a83f24602";
const at=route=>new URL(route.replace(/^\//,""),base).href;
test.beforeEach(async({request})=>{
  const response=await request.get(at("release.json"),{headers:{"Cache-Control":"no-cache"}});
  expect(response.ok()).toBeTruthy();
  const manifest=await response.json();
  expect(manifest.commit).toBe(mergedCommit);
  console.log("CH2_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});
const digit=await readFile(new URL("../../content/chapter-2/decimal-digit-counter-reference.s",import.meta.url),"utf8");
const entries=[
 ["add-subtract","li t1, 5","li t1, 9","t2","0x0000000000000010"],
 ["carry-overflow","li t1, 1","li t1, 2","t3","0x0000000000000001"],
 ["word-results","li t1, 1","li t1, 2","t2","0xffffffff80000001"],
 ["change-selected-bits","li t0, 0xb4","li t0, 0x94","t1","0x0000000000000000"],
 ["shift-and-sign","li t1, 2","li t1, 1","t2","0xfffffffffffffff0"],
 ["compare-same-bits","li t0, -1","li t0, 2","t2","0x0000000000000000"],
 ["branch-next-pc","addi t0, x0, 7","addi t0, x0, 3","branch","taken"],
 ["jump-next-pc","addi t2,x0,7","addi t2,x0,8","jump","8"],
 ["loop-sum","addi t0, x0, 3","addi t0, x0, 2","branch","fall-through"],
 ["multiply-halves","li t1,3","li t1,4","t2","0xfffffffffffffff8"],
 ["divide-and-remainder","li t1,3","li t1,2","t2","0xfffffffffffffffd"],
 ["decimal-digit-counter","","","result","4"],
];
const matrix=false;
const viewports=matrix?[[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
for(const [route,from,to,reg,wanted] of entries)for(const viewport of viewports)test("Chapter II reference: "+route+(viewport?" "+viewport.width+" "+viewport.theme:""),async({page},info)=>{
  test.skip(matrix&&info.project.name!=="desktop","Explicit viewport matrix");
  test.setTimeout(120000);
  if(viewport)await page.setViewportSize({width:viewport.width,height:viewport.height});
  await page.goto(at("lessons/"+route+"/"));
  if(viewport)await setTheme(page,viewport.theme);
  await page.evaluate(()=>scrollTo(0,0));
  const suffix=viewport?viewport.width+"-"+viewport.theme:info.project.name;
  const summary=page.locator("#chapter-live-step");
  const badge=page.locator("#state-badge");
  const starter=await page.locator("#source").inputValue();
  await expect(summary).toBeHidden();
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
  await expect(page.locator(".build-toolbar button.primary:visible")).toHaveCount(1);
  await expect(page.locator(reg==="result"?"#debug":"#step")).toBeHidden();
  await expect(page.locator(".source-fold-placeholder")).toHaveCount(0);
  const initial=await page.evaluate(()=>{
    const editor=document.querySelector("#source-editor").getBoundingClientRect(),toolbar=document.querySelector(".build-toolbar").getBoundingClientRect(),header=document.querySelector(".editor-panel .panel-heading").getBoundingClientRect();
    const lines=[...document.querySelectorAll(".cm-line")].filter(n=>{const r=n.getBoundingClientRect();return n.textContent.trim()&&r.top>=0&&r.bottom<=innerHeight&&r.bottom<=editor.bottom}).length;
    return {gap:toolbar.top-editor.bottom,headerHeight:header.height,editorHeight:editor.height,headerBottom:header.bottom,lines,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(initial.overflow).toBeLessThanOrEqual(0);expect(Math.abs(initial.gap)).toBeLessThanOrEqual(16);
  expect(initial.headerHeight).toBeLessThanOrEqual(56);expect(initial.editorHeight).toBeLessThanOrEqual(361);
  if(viewport)expect(initial.lines).toBeGreaterThanOrEqual(viewport.width===360?1:3);
  await page.screenshot({path:".artifacts/published-ch2-"+route+"-"+suffix+"-initial.png"});
  const edited=reg==="result"?digit.replace("li t0,100","li t0,1000"):starter.replace(from,to);
  expect(edited).not.toBe(starter);
  await fillSource(page,edited);
  if(viewport)await page.screenshot({path:".artifacts/published-ch2-"+route+"-"+suffix+"-edit.png"});
  if(reg==="result"){
    await page.getByRole("button",{name:"Run to result",exact:true}).click();
    await expect(badge).toHaveText("Paused",{timeout:45000});
    await expect(summary).toContainText("t2 = "+wanted);
    await expect(summary).toContainText("t0 = 1000");
  }else{
    await page.getByRole("button",{name:"Start debugging",exact:true}).click();
    await expect(badge).toHaveText("Paused",{timeout:45000});
    await expect(summary).toBeVisible();
    const before=await summary.locator('[data-live-step="current"]').textContent();
    await page.getByRole("button",{name:"Step instruction",exact:true}).click();
    await expect(badge).toHaveText("Paused",{timeout:45000});
    await expect(summary.locator('[data-live-step="current"]')).not.toHaveText(before);
    if(reg==="branch"){
      await expect(summary.locator('[data-live-step="destination"]')).toContainText(wanted);
      await expect(page.locator("#branch-outcome")).toContainText("Observed "+wanted+" path");
    }else if(reg==="jump"){
      await expect(summary.locator('[data-live-step="destination"]')).toContainText("Actual next PC");
      await page.locator("#step").click();
      await expect(summary).toContainText("Actual t2 = "+wanted);
    }else{
      await expect(page.locator('[data-number-register="'+reg+'"] [data-read="hex"]')).toHaveText(wanted);
      await expect(summary.locator('[data-live-step="destination"]')).toContainText(wanted);
    }
  }
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
  await expect(page.locator(".build-toolbar button.primary:visible")).toHaveCount(1);
  await expect(page.locator("#debug")).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>{
    const a=document.querySelector(".build-toolbar .primary").getBoundingClientRect(),e=document.querySelector("#source-editor").getBoundingClientRect(),r=(document.querySelector('#chapter-live-step [data-live-step="destination"]:not([hidden])')??document.querySelector('#chapter-live-step [data-live-step="current"]')).getBoundingClientRect();
    return a.top>=0&&a.bottom<=innerHeight&&r.top>=0&&r.bottom<=innerHeight&&Math.min(e.bottom,innerHeight)-Math.max(e.top,0)>=60;
  })).toBe(true);
  const geometry=await page.evaluate(()=>{
    const editor=document.querySelector("#source-editor").getBoundingClientRect(),toolbar=document.querySelector(".build-toolbar").getBoundingClientRect(),result=document.querySelector("#chapter-live-step").getBoundingClientRect();
    return {sourceActionGap:toolbar.top-editor.bottom,feedbackGap:result.top-toolbar.bottom,overflow:document.documentElement.scrollWidth-innerWidth,scrollY};
  });
  expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
  console.log("CH2",JSON.stringify({route,viewport,initial,geometry,actual:await summary.innerText()}));
  await page.screenshot({path:".artifacts/published-ch2-"+route+"-"+suffix+"-result.png"});
  await page.locator("#stop").click();await expect(summary).toBeHidden();
});

test("Chapter II actual result exercise, stale edit, diagnostic and recovery",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto(at("lessons/add-subtract/"));
  const starter=await page.locator("#source").inputValue();
  await page.locator('#chapter-exercise [data-chapter-draft="exercise"]').click();
  const wrong=await page.locator("#source").inputValue();
  await expect(page.locator(".build-toolbar button.primary:visible")).toHaveText("Run to result");
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
  const run=page.getByRole("button",{name:"Run to result",exact:true}),summary=page.locator("#chapter-live-step");
  const badge=page.locator("#state-badge"),result=page.locator('[data-result-register="t2"] [data-read="unsigned"]');
  await run.click();await expect(badge).toHaveText("Paused",{timeout:45000});
  await expect(result).toHaveText("15");await expect(summary).toContainText("0x000000000000000f");
  const repair=wrong.replace("addi t2, t2, 3","addi t2, t2, -3");
  await fillSource(page,repair);await expect(summary).toBeHidden();
  await run.click();await expect(badge).toHaveText("Paused",{timeout:45000});
  await expect(result).toHaveText("9");await expect(summary).toContainText("0x0000000000000009");
  await page.screenshot({path:".artifacts/published-ch2-result-repair-"+info.project.name+".png"});
  await fillSource(page,repair.replace("inspect_result:","not_the_result:"));
  await expect(summary).toBeHidden();await run.click();
  await expect(page.locator("#run-status")).toContainText("No unique linked inspect_result",{timeout:45000});
  await expect(summary).toBeHidden();await expect(result).toHaveText("—");
  await page.screenshot({path:".artifacts/published-ch2-result-error-"+info.project.name+".png"});
  await fillSource(page,repair);
  if(await page.locator("#workspace-tools-dock").isVisible())await page.getByRole("button",{name:"Tools",exact:true}).click();
  await run.click();await expect(badge).toHaveText("Paused",{timeout:45000});
  await expect(result).toHaveText("9");
  await page.locator("#continue").click();await expect(badge).toHaveText("Finished",{timeout:45000});
  await expect(summary).toBeHidden();await expect(result).toHaveText("—");
  await page.locator('#chapter-draft-controls [data-chapter-draft="explore"]').click();
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(page.locator(".build-toolbar button.primary:visible")).toHaveText("Start debugging");
});


test("published 2.1 actual edited bits, stale/error and recovery",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto(at("lessons/read-bits/"));
  const source=await page.locator("#source").inputValue(),run=page.getByRole("button",{name:"Run to result",exact:true});
  const value=page.locator('[data-number-register="t2"] [data-read="hex"]');
  await fillSource(page,source.replace("0x2a","0x3b"));
  await run.click();await expect(value).toHaveText("0x000000000000004b",{timeout:45000});
  await expect(value).toBeInViewport();await expect(run).toBeInViewport();
  await page.screenshot({path:".artifacts/published-ch2-read-bits-"+info.project.name+"-result.png"});
  await fillSource(page,source.replace("inspect_result:","not_the_result:"));
  await expect(value).toHaveText("—");await run.click();
  await expect(page.locator("#run-status")).toContainText("No unique linked inspect_result",{timeout:45000});
  await expect(value).toHaveText("—");
  await page.screenshot({path:".artifacts/published-ch2-read-bits-"+info.project.name+"-error.png"});
  await fillSource(page,source.replace("0x2a","0xff"));
  if(await page.locator("#workspace-tools-dock").isVisible())await page.getByRole("button",{name:"Tools",exact:true}).click();
  await run.click();await expect(value).toHaveText("0x000000000000010f",{timeout:45000});
  await expect(value).toBeInViewport();await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});await expect(value).toHaveText("—");
  console.log("CH2_ROUTE",JSON.stringify({route:"read-bits",project:info.project.name,actual:"0x4b, 0x10f",staleErrorRecovery:true}));
});
test("published 2.2 actual signed and unsigned readings",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto(at("lessons/one-pattern-two-readings/"));
  const source=await page.locator("#source").inputValue();
  await page.locator("#focus-source").click();await expect(page.locator("#source")).toHaveValue(source);
  await page.locator("#focus-source").click();await expect(page.locator("#source")).toHaveValue(source);
  await page.locator(".build-toolbar .primary").click();
  await expect(page.locator("#number-observation-status")).toHaveText(/^Actual paused PC/,{timeout:45000});
  for(const [reg,value] of [["t0","0x0000000000000005"],["t1","0xfffffffffffffffa"],["t2","0xfffffffffffffffb"]]){
    await page.locator("#step").click();
    await expect(page.locator('[data-number-register="'+reg+'"] [data-read="hex"]')).toHaveText(value,{timeout:45000});
  }
  await expect(page.locator("#number-step-summary")).toContainText("signed -5");
  await expect(page.locator("#number-step-summary")).toBeInViewport();await expect(page.locator("#step")).toBeInViewport();
  await page.screenshot({path:".artifacts/published-ch2-one-pattern-two-readings-"+info.project.name+"-result.png"});
  await page.locator("#number-register-details summary").press("Enter");
  await expect(page.locator('[data-number-register="t2"] [data-read="unsigned"]')).toHaveText("18446744073709551611");
  await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  console.log("CH2_ROUTE",JSON.stringify({route:"one-pattern-two-readings",project:info.project.name,actual:"-5 / 18446744073709551611"}));
});

const opening=await readFile(new URL("../../content/opening/write-your-own-program-reference.s",import.meta.url),"utf8");
async function importAndRun(page,buffer,name,expected){
  await page.goto(at("playground/"));
  await openTools(page,"projects");
  const menu=page.locator(".project-actions");if(!(await menu.evaluate(node=>node.open)))await menu.locator(":scope > summary").click();
  const chooser=page.waitForEvent("filechooser");await page.locator("#import-file").click();
  await (await chooser).setFiles({name,mimeType:"text/plain",buffer});
  await expect(page.locator("#import-project-kind")).toHaveValue("program");
  await page.getByRole("button",{name:"Open imported project"}).click();
  const code=buffer.toString();await expect(page.locator("#source")).toHaveValue(code);
  const line=code.split("\n").indexOf("inspect_result:")+2;
  await page.locator('[data-breakpoint-line="'+line+'"]').click();
  await page.locator("#debug").click();await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await openTools(page,"registers");await expect(page.locator("#t2-decimal")).toHaveText(expected);
  await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  console.log("CH2_TRANSFER",JSON.stringify({name,expected,exactBytes:buffer.length}));
}
test("published opening transfer executes the exact downloaded program and edited copy",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto(at("lessons/take-program-outside/"));
  const download=page.waitForEvent("download");
  await page.getByRole("link",{name:"Download the reference source"}).click();
  const bytes=await readFile(await (await download).path());expect(bytes.toString()).toBe(opening);
  const edited=bytes.toString().replace("addi t0, x0, 7","addi t0, x0, 4").replace("addi t1, x0, 5","addi t1, x0, 8").replace("addi t3, x0, 9","addi t3, x0, 3");
  await importAndRun(page,bytes,"opening-reference.s","21");
  await importAndRun(page,Buffer.from(edited),"edited-opening.s","15");
  await page.screenshot({path:".artifacts/published-ch2-opening-transfer-"+info.project.name+".png"});
});
