// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
const actual=page=>page.locator('[data-live-step="destination"]');
const executed=page=>page.locator('[data-live-step="last"]');
const summary=page=>page.locator("#chapter-live-step");
const badge=page=>page.locator("#state-badge");
const hex=n=>"0x"+BigInt.asUintN(64,BigInt(n)).toString(16).padStart(16,"0");
const action=async(page,name)=>{
  await page.getByRole("button",{name,exact:true}).click();
  await expect(badge(page)).toHaveText("Paused",{timeout:45000});
};
async function evidence(page,info,label,selector=actual(page)){
  // No scroll after the execution action; the actual feedback and action must
  // already coexist on screen with a usable portion of the complete source.
  const selectorText=await selector.evaluate(el=>`[data-live-step="${el.dataset.liveStep}"]`);
  await expect.poll(()=>page.evaluate(selector=>{
    const action=document.querySelector(".build-toolbar .primary").getBoundingClientRect();
    const detail=document.querySelector(selector).getBoundingClientRect();
    const editor=document.querySelector("#source-editor").getBoundingClientRect();
    return action.top>=0&&action.bottom<=innerHeight&&detail.top>=0&&detail.bottom<=innerHeight&&
      Math.min(editor.bottom,innerHeight)-Math.max(editor.top,0)>=60;
  },selectorText)).toBe(true);
  const geometry=await page.evaluate(()=>{
    const editor=document.querySelector("#source-editor").getBoundingClientRect();
    const toolbar=document.querySelector(".build-toolbar").getBoundingClientRect();
    const panel=document.querySelector("#chapter-live-step").getBoundingClientRect();
    return {sourceAction:toolbar.top-editor.bottom,actionResult:panel.top-toolbar.bottom,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(Math.abs(geometry.sourceAction)).toBeLessThanOrEqual(16);
  expect(Math.abs(geometry.actionResult)).toBeLessThanOrEqual(16);
  expect(geometry.overflow).toBeLessThanOrEqual(0);
  console.log("COMPACT",JSON.stringify({label,project:info.project.name,viewport:page.viewportSize(),geometry,actual:await summary(page).innerText()}));
  await page.screenshot({path:info.outputPath(label+".png")});
}
for(const viewport of [{width:360,height:800},{width:768,height:1024}].flatMap(size=>["light","dark"].map(theme=>({...size,theme})))){
 test("arithmetic result-first action and task output "+viewport.width+" "+viewport.theme,async({page},info)=>{
  test.skip(info.project.name!=="desktop","Explicit widths");
  test.setTimeout(180000);
  await page.setViewportSize({width:viewport.width,height:viewport.height});
  await page.goto("/lessons/add-subtract/");
  await setTheme(page,viewport.theme);
  const starter=await page.locator("#source").inputValue();
  await action(page,"Start debugging");
  const previous=await page.locator('[data-number-register="t2"] [data-read="hex"]').textContent();
  await action(page,"Step instruction");
  await expect(actual(page)).toHaveText("Actual t2 = "+hex(12)+(previous===hex(12)?" (unchanged)":""));
  await expect(executed(page)).toContainText("add t2,t0,t1");
  await expect(page.locator("#arithmetic-step-rows")).toContainText("t2: "+previous+" → "+hex(12));
  await evidence(page,info,"default-add");
  const fresh=starter.replace("li t1, 5","li t1, 9").replace("add t2, t0, t1","li t2, 3\n    add t2, t0, t1");
  await fillSource(page,fresh);await expect(summary(page)).toBeHidden();
  await action(page,"Start debugging");await action(page,"Step instruction");
  await expect(actual(page)).toHaveText("Actual t2 = "+hex(16));
  await expect(page.locator("#arithmetic-step-rows")).toContainText("t2: "+hex(3)+" → "+hex(16));
  await evidence(page,info,"fresh-add");
  // A newly initialized destination equals the freshly edited sum: no lost
  // write just because the values are equal.
  const edited=starter.replace("li t1, 5","li t1, 9").replace("add t2, t0, t1","li t2, 16\n    add t2, t0, t1");
  await fillSource(page,edited);await expect(summary(page)).toBeHidden();
  await action(page,"Start debugging");await action(page,"Step instruction");
  await expect(actual(page)).toHaveText("Actual t2 = "+hex(16)+" (unchanged)");
  await expect(page.locator("#arithmetic-step-rows")).toContainText("t2: "+hex(16)+" → "+hex(16));
  await evidence(page,info,"equal-fresh-add");
  await action(page,"Step instruction");await action(page,"Step instruction");await action(page,"Step instruction");
  await expect(executed(page)).toContainText("add zero,t0,t1");
  await expect(executed(page)).toContainText("Write discarded: x0 remains "+hex(0));
  await expect(actual(page)).toContainText("Checkpoint readings: Actual t2 = "+hex(16));
  await expect(page.locator("#arithmetic-step-rows")).toContainText("x0: "+hex(0)+" → "+hex(0));
  await evidence(page,info,"x0-final-step",executed(page));
  await page.locator("#stop").click();await expect(summary(page)).toBeHidden();
  await fillSource(page,edited.replace("add t2, t0, t1","not_an_instruction"));
  await page.getByRole("button",{name:"Start debugging",exact:true}).click();
  await expect(badge(page)).toHaveText("Error",{timeout:45000});await expect(summary(page)).toBeHidden();

  await page.goto("/lessons/shift-and-sign/");
  await page.locator('#chapter-exercise [data-chapter-draft="exercise"]').click();
  const shift=await page.locator("#source").inputValue();
  await fillSource(page,shift.replace("sra t2","srl t2").replace("srl t3","sra t3"));
  await action(page,"Run to result");
  await expect(actual(page)).toHaveText("Checkpoint readings: Actual t2 = "+hex("0x3ffffffffffffffd")+" · t3 = "+hex(-3));
  await expect(executed(page)).toBeHidden();
  await evidence(page,info,"shift-exercise");
  await fillSource(page,shift);await expect(summary(page)).toBeHidden();
  await action(page,"Run to result");
  await expect(actual(page)).toHaveText("Checkpoint readings: Actual t2 = "+hex(-3)+" · t3 = "+hex("0x3ffffffffffffffd"));
  await page.locator("#stop").click();await expect(summary(page)).toBeHidden();

  await page.goto("/lessons/divide-and-remainder/");
  await page.locator('#chapter-exercise [data-chapter-draft="exercise"]').click();
  const division=await page.locator("#source").inputValue();
  await fillSource(page,division.replace("divu t2","div t2").replace("remu t3","rem t3"));
  await action(page,"Run to result");
  const readings=[["t2",-2],["t3",-1],["t4",1431655763],["t5",0]];
  for(const [reg,value] of readings){
    await expect(actual(page)).toContainText(reg+" = "+hex(value));
    await expect(page.locator(`[data-result-register="${reg}"] [data-read="hex"]`)).toHaveText(hex(value));
  }
  await expect(actual(page)).not.toContainText("t6");
  await expect(executed(page)).toBeHidden();
  await evidence(page,info,"division-exercise");
  await page.locator("#continue").click();await expect(badge(page)).toHaveText("Finished",{timeout:45000});
  await expect(summary(page)).toBeHidden();
 });
}
