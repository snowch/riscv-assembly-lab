// Copyright © 2026 Christopher Snow
// Helpers for migrated live checks: every learner edit is a literal complete
// program shown in the canonical editor. No fragment fixture/report wrapper.
import {expect} from "@playwright/test";
import {fillSource,openTools} from "./editor-helpers.js";
import {chooseChapterBreakpoint,startChapterActivity} from "./chapter2-actions.js";
export const source=page=>page.locator("#source");
export const badge=page=>page.locator("#state-badge");
export const reading=(page,reg,kind="unsigned")=>page.locator(`[data-number-register="${reg}"] [data-read="${kind}"]`);
export const program=body=>".option norvc\n.text\n.globl _start\n_start:\n"+body+"\ninspect_result:\n    addi a0, x0, 0\n    addi a7, x0, 2\n    ecall\n";
export const addProgram=(a,b)=>program(`    li t0, ${a}\n    li t1, ${b}\n    add t2, t0, t1`);
export async function canonical(page,id="add-subtract"){
  await page.goto("/lessons/"+id+"/");
  await expect(source(page)).toHaveValue(/\.globl _start/);
  await expect(page.locator("#workspace-tools-toggle")).toBeEnabled();
}
export async function activity(page,id){
  await page.locator(`[data-chapter-draft="${id}"]`).click();
}
export async function selectResult(page){
  await chooseChapterBreakpoint(page,"chapter-breakpoint");
}
export async function runResult(page){
  await selectResult(page);
  await startChapterActivity(page);
  await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await expect(page.locator("#number-observation-status")).toContainText("inspect_result");
}
export async function finish(page){
  await page.locator("#continue").click();
  await expect(badge(page)).toHaveText("Finished",{timeout:45000});
}
export async function projectActions(page){
  await openTools(page,"projects");
  const menu=page.locator(".project-actions");
  if(!(await menu.evaluate(node=>node.open)))await menu.locator(":scope > summary").click();
}
export async function copyLesson(page){
  await projectActions(page);
  await page.locator("#copy-project").click();
  await expect(page.locator("#return-lesson")).toBeVisible();
}
export async function edit(page,value){await fillSource(page,value);}
// A copied complete program owns its setup and exit; inspect at an explicit
// source-line breakpoint in the independent project rather than a report.
export async function pauseProjectResult(page,reg,wanted){
  const code=await source(page).inputValue();
  const lines=code.split("\n"),label=lines.findIndex(x=>x.trim()==="inspect_result:");
  const line=lines.findIndex((x,i)=>i>label&&x.trim()&&!x.trim().startsWith("#"))+1;
  expect(label).toBeGreaterThan(-1);expect(line).toBeGreaterThan(label+1);
  await openTools(page,"debugger");
  await page.locator(`[data-breakpoint-line="${line}"]`).click();
  await page.locator("#debug").click();
  await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await openTools(page,"registers");await expect(page.locator("#"+reg+"-decimal")).toHaveText(String(wanted));
}
