// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {fillSource,openTools} from "./editor-helpers.js";
import {canonical,activity,source,reading,selectResult,runResult,finish,badge,addProgram} from "./final-clean-break-actions.js";
import {startChapterActivity} from "./chapter2-actions.js";

test("loading the reference keeps the example and the prior exercise draft across reload",async({page})=>{
 await canonical(page);
 const example=addProgram(19,23);await fillSource(page,example);
 await activity(page,"exercise");
 const initial=await source(page).inputValue(),attempt=initial+"\n# My exercise attempt";
 await fillSource(page,attempt);await page.locator("#restore").click();await expect(source(page)).toHaveValue(initial);
 await page.reload();await expect(source(page)).toHaveValue(example);
 await activity(page,"exercise");await page.locator("#restore").click();await expect(source(page)).toHaveValue(attempt);
 await activity(page,"explore");await expect(source(page)).toHaveValue(example);
});
test("an exercise build error is separate from an output mismatch",async({page})=>{
 await canonical(page);await activity(page,"exercise");
 const attempt=await source(page).inputValue();
 await runResult(page);await expect(reading(page,"t2")).toHaveText("15");
 await fillSource(page,attempt.replace("addi t2, t2, 3","unrecognised_instruction t2, t0, t1"));
 await startChapterActivity(page);await expect(badge(page)).toHaveText("Error",{timeout:45000});
 await expect(page.locator("#diagnostic-lines")).not.toBeEmpty();await expect(reading(page,"t2")).toHaveText("—");
 await fillSource(page,attempt.replace("addi t2, t2, 3","addi t2, t2, -3"));
 await runResult(page);await expect(reading(page,"t2")).toHaveText("9");
});
test("the optional exercise leaves a paused example untouched until explicitly loaded",async({page})=>{
 await canonical(page);const example=await source(page).inputValue();
 await startChapterActivity(page);await expect(badge(page)).toHaveText("Paused",{timeout:45000});
 const pc=await page.locator("#step-location").textContent();
 await page.locator("#chapter-exercise").scrollIntoViewIfNeeded();
 await expect(source(page)).toHaveValue(example);await expect(page.locator("#step-location")).toHaveText(pc);
 await expect(page.locator(".source-code-editor")).toHaveCount(1);
 await activity(page,"exercise");await expect(page.locator("#continue")).not.toBeVisible();
 await expect(reading(page,"t0")).toHaveText("—");
 await activity(page,"explore");await expect(source(page)).toHaveValue(example);
 await runResult(page);await expect(reading(page,"t2")).toHaveText("12");await finish(page);
});
test("returning from a saved exercise keeps the toolbar and working height steady",async({page})=>{
 await canonical(page);const example=(await source(page).inputValue())+"\n"+Array.from({length:30},(_,i)=>"# comment "+i).join("\n");
 await fillSource(page,example);await activity(page,"exercise");const exercise=(await source(page).inputValue())+"\n# saved practice";
 await fillSource(page,exercise);await activity(page,"explore");await page.reload();
 const height=await page.locator("#source-editor").evaluate(el=>el.getBoundingClientRect().height);
 let practiceHeight;
 for(let attempt=0;attempt<3;attempt++){
  await activity(page,"exercise");await expect(source(page)).toHaveValue(exercise);
  const currentHeight=await page.locator("#source-editor").evaluate(el=>el.getBoundingClientRect().height);
  if(practiceHeight===undefined)practiceHeight=currentHeight;
  expect(currentHeight).toBe(practiceHeight);
  expect(currentHeight).toBeGreaterThanOrEqual(220);expect(currentHeight).toBeLessThanOrEqual(360);
  const back=page.locator("#chapter-draft-controls [data-chapter-draft=explore]");
  await back.evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-100));
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(100);
  const before=await page.locator(".build-toolbar").evaluate(el=>el.getBoundingClientRect().top);
  console.log("DRAFT_POSITION_BEFORE",await page.evaluate(()=>({scrollY,toolbar:document.querySelector(".build-toolbar").getBoundingClientRect().top,editor:document.querySelector("#source-editor").getBoundingClientRect().height})));
  await back.click();await expect(source(page)).toHaveValue(example);
  console.log("DRAFT_POSITION_AFTER",await page.evaluate(()=>({scrollY,toolbar:document.querySelector(".build-toolbar").getBoundingClientRect().top,editor:document.querySelector("#source-editor").getBoundingClientRect().height})));
  await expect.poll(async()=>Math.abs(await page.locator(".build-toolbar").evaluate(el=>el.getBoundingClientRect().top)-before)).toBeLessThanOrEqual(1.5);
  expect(await page.locator("#source-editor").evaluate(el=>el.getBoundingClientRect().height)).toBe(height);
  expect(await page.evaluate(()=>Math.abs(document.querySelector(".build-toolbar").getBoundingClientRect().top-document.querySelector("#source-editor").getBoundingClientRect().bottom))).toBeLessThanOrEqual(16);
 }
});

for(const fallback of [false,true]){
 test(`${fallback?"modal fallback":"native fullscreen"} returns to the same editor position after loading the example`,async({page})=>{
  if(fallback)await page.addInitScript(()=>Object.defineProperty(document,"fullscreenEnabled",{get:()=>false}));
  await canonical(page);
  const example=await source(page).inputValue();
  await activity(page,"exercise");
  await openTools(page,"setup");
  await page.locator("#fullscreen-workspace").evaluate(el=>el.scrollIntoView({block:"center",inline:"nearest"}));
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(100);
  const top=()=>page.locator(".build-toolbar").evaluate(el=>el.getBoundingClientRect().top);
  const before=await top();
  console.log("FULLSCREEN_POSITION_BEFORE",await page.evaluate(()=>({scrollY,scrollMax:document.documentElement.scrollHeight-innerHeight,toolbar:document.querySelector(".build-toolbar").getBoundingClientRect().top,root:document.querySelector("#workbench").getBoundingClientRect().top,button:document.querySelector("#fullscreen-workspace").getBoundingClientRect().top})));
  await page.locator("#fullscreen-workspace").click();
  await expect(page.locator(".workbench-dialog")).toHaveJSProperty("open",true);
  if(!fallback)await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe("workbench");
  await page.locator("#chapter-draft-controls [data-chapter-draft=explore]").click();
  await expect(source(page)).toHaveValue(example);
  await openTools(page,"setup");
  await page.locator("#fullscreen-workspace").click();
  await expect(page.locator(".workbench-dialog")).toHaveJSProperty("open",false);
  console.log("FULLSCREEN_POSITION_AFTER",await page.evaluate(()=>({scrollY,scrollMax:document.documentElement.scrollHeight-innerHeight,toolbar:document.querySelector(".build-toolbar").getBoundingClientRect().top,root:document.querySelector("#workbench").getBoundingClientRect().top,button:document.querySelector("#fullscreen-workspace").getBoundingClientRect().top})));
  await expect.poll(async()=>Math.abs(await top()-before)).toBeLessThanOrEqual(1.5);
  await expect(page.locator("#fullscreen-workspace")).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}
