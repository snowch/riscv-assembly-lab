// Copyright © 2026 Christopher Snow
// A learner-visible recovery journey; each observation comes from the same
// real workbench/guest as the normal lesson, never a simulated result.
import { expect, test } from "@playwright/test";
import { fillSource, openTools } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const matrix=process.env.CHAPTER1_VIEWPORT_MATRIX === "1";
const cases=matrix ? [[360,800],[768,1024]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))) : [null];

for(const viewport of cases) test("Chapter I keyboard folding, actual error and recovery"+(viewport?" "+viewport.width+" "+viewport.theme:""),async({page},info)=>{
  test.skip(matrix&&info.project.name!=="desktop","Explicit evidence viewport");
  test.setTimeout(120000);
  if(viewport) await page.setViewportSize({width:viewport.width,height:viewport.height});
  await page.goto("/lessons/focus-on-instructions/");
  if(viewport) await setTheme(page,viewport.theme);
  const suffix=viewport?viewport.width+"-"+viewport.theme:info.project.name;
  const capture=async moment=>page.screenshot({path:".artifacts/ch1-recovery-"+suffix+"-"+moment+".png"});
  const summary=page.locator("#chapter-live-step");
  const pc=page.locator('[data-instruction-register="pc"]');
  const t0=page.locator('[data-instruction-register="t0"]');
  const t2=page.locator('[data-instruction-register="t2"]');
  const badge=page.locator("#state-badge");
  const step=page.locator("#step");
  const source=page.locator("#source");
  const starter=await source.inputValue();
  await expect(page.locator(".source-fold-placeholder")).toHaveCount(0);
  await capture("expanded");
  await page.locator("#focus-source").press("Enter");
  await expect(page.locator(".source-fold-placeholder")).toHaveCount(2);
  await expect(source).toHaveValue(starter);
  await capture("folded");

  await step.click();
  await expect(badge).toHaveText("Paused",{timeout:45000});
  await expect(step).toBeFocused();
  for(const [field,value] of [[t0,"4096"],[t0,"4097"]]){
    const before=await pc.textContent();
    await step.press("Enter");
    await expect(pc).not.toHaveText(before);
    await expect(field).toHaveText(value);
    await expect(badge).toHaveText("Paused");
    await expect(step).toBeFocused();
  }
  const beforeFold=await pc.textContent();
  await openTools(page,"setup");
  await expect(page.locator("#fold-entry")).toBeVisible();
  await page.locator("#fold-entry").press("Space");
  await page.getByRole("button",{name:"Tools",exact:true}).click();
  await expect(pc).toHaveText(beforeFold);
  await expect(source).toHaveValue(starter);
  await expect(summary).toBeVisible();
  await capture("fold-at-pause");

  const bad=starter.replace("li t0, 4097","bogus_opcode t0, 4097");
  expect(bad).not.toBe(starter);
  await fillSource(page,bad);
  await expect(summary).toBeHidden();
  await expect(page.locator("#opening-step-detail")).toBeHidden();
  await expect(page.locator("#opening-step-detail-rows tr")).toHaveCount(0);
  await step.click();
  await expect(badge).toHaveText("Error",{timeout:45000});
  await expect(summary).toBeHidden();
  await expect(page.locator("#opening-step-detail")).toBeHidden();
  await expect(page.locator("#opening-step-detail-rows tr")).toHaveCount(0);
  await expect(page.locator("#diagnostic-lines")).toContainText("bogus_opcode");
  await page.locator("#diagnostic-lines").scrollIntoViewIfNeeded();
  await capture("error");

  await page.locator("#restore").click();
  await expect(source).toHaveValue(starter);
  if(await page.locator("#workspace-tools-dock").isVisible()) await page.getByRole("button",{name:"Tools",exact:true}).click();
  await step.click();
  await expect(badge).toHaveText("Paused",{timeout:45000});
  for(let i=0;i<4;i++){
    const before=await pc.textContent();
    await step.press("Enter");
    await expect(pc).not.toHaveText(before);
    await expect(badge).toHaveText("Paused");
  }
  await expect(t2).toHaveText("4102");
  await expect(summary).toContainText("t2 = 4102");
  await expect(summary.locator('[data-live-step="destination"]')).toBeInViewport();
  await expect(step).toBeInViewport();
  await capture("recovered");
  await page.locator("#continue").click();
  await expect(badge).toHaveText("Finished",{timeout:45000});
  await expect(summary).toBeHidden();
  await expect(page.locator("#opening-step-detail")).toBeHidden();
  await expect(page.locator("#opening-step-detail-rows tr")).toHaveCount(0);
  await expect(source).toHaveValue(starter);
});

test("composed learner and project context preserve the complete source and current description",async({page})=>{
  test.setTimeout(90000);
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  for(const route of ["meet-the-machine","write-your-own-program","read-bits","one-pattern-two-readings"]){
    await page.goto("/lessons/"+route+"/");
    const source=await page.locator("#source").inputValue();
    await openTools(page,"projects");
    await page.locator("#new-project").click();
    await page.locator("#new-project-kind").selectOption("asm");
    await page.locator("#new-project-form button[type=submit]").click();
    await expect(page.locator("#new-project-dialog")).toBeHidden();
    await expect(page.locator(".project-intro-description")).toBeVisible();
    await expect(page.locator(".reference-introduction")).toBeHidden();
    await page.locator("#return-lesson").click();
    await expect(page.locator(".project-intro-description")).toBeHidden();
    await expect(page.locator(".reference-introduction")).toBeVisible();
    await expect(page.locator("#source")).toHaveValue(source);
  }
  expect(errors).toEqual([]);
});
