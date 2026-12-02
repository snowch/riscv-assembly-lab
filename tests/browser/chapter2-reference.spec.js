// Copyright © 2026 Christopher Snow
// Real current-source evidence for the coherent Chapter II reference reuse.
import { expect,test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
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
const matrix=process.env.CHAPTER2_VIEWPORT_MATRIX==="1";
const viewports=matrix?[[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
for(const [route,from,to,reg,wanted] of entries)for(const viewport of viewports)test("Chapter II reference: "+route+(viewport?" "+viewport.width+" "+viewport.theme:""),async({page},info)=>{
  test.skip(matrix&&info.project.name!=="desktop","Explicit viewport matrix");
  test.setTimeout(120000);
  if(viewport)await page.setViewportSize({width:viewport.width,height:viewport.height});
  await page.goto("/lessons/"+route+"/");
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
  await page.screenshot({path:".artifacts/ch2-"+route+"-"+suffix+"-initial.png"});
  const edited=reg==="result"?digit.replace("li t0,100","li t0,1000"):starter.replace(from,to);
  expect(edited).not.toBe(starter);
  await fillSource(page,edited);
  if(viewport)await page.screenshot({path:".artifacts/ch2-"+route+"-"+suffix+"-edit.png"});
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
  await page.screenshot({path:".artifacts/ch2-"+route+"-"+suffix+"-result.png"});
  await page.locator("#stop").click();await expect(summary).toBeHidden();
});

test("Chapter II actual result exercise, stale edit, diagnostic and recovery",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto("/lessons/add-subtract/");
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
  await page.screenshot({path:".artifacts/ch2-result-repair-"+info.project.name+".png"});
  await fillSource(page,repair.replace("inspect_result:","not_the_result:"));
  await expect(summary).toBeHidden();await run.click();
  await expect(page.locator("#run-status")).toContainText("No unique linked inspect_result",{timeout:45000});
  await expect(summary).toBeHidden();await expect(result).toHaveText("—");
  await page.screenshot({path:".artifacts/ch2-result-error-"+info.project.name+".png"});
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
