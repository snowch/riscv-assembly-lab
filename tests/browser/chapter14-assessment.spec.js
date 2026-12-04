// Copyright © 2026 Christopher Snow
// Current ordinary assessment shell, genuine CPU observations only.
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource} from "./editor-helpers.js";
import {packagedRelease} from "./packaged-release.js";
import {ownStatsSource,ownStatsLibrary} from "../fixtures/chapter14-own-array.js";
const root=new URL("../../content/chapter-14/",import.meta.url);
const read=path=>readFile(new URL(path,root),"utf8");
const array=JSON.parse(await read("array-statistics.json")),data=array.blankTaskContract.dataSpecification.source;
const id=(p,n)=>p.locator("#"+n);
async function choose(page,key){
 const b=page.locator('button[data-chapter-draft="'+key+'"]').first();
 await b.evaluate(el=>{const d=el.closest("details");if(d)d.open=true;});await b.click();
}
async function paused(page){
 await id(page,"run").click();await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:60000});
}
async function finish(page){
 await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:60000});
}
test("XIV blank own assembly, independent caller and corrected scaffold share genuine project result",async({page,context})=>{
 test.setTimeout(150000);const release=await packagedRelease(context);
 try{
  await page.goto(release.base+"/lessons/array-statistics/");await expect(id(page,"source")).toHaveValue("");
  await expect(page.locator('button[data-chapter-draft="reference"]')).toBeDisabled();
  await fillSource(page,ownStatsSource(["-3","7","2","-5","4"],data));await paused(page);
  await expect(id(page,"stats-output")).toContainText("+0 -5");await expect(id(page,"stats-registers")).toContainText("s2: 5");
  await finish(page);await expect(page.locator('button[data-chapter-draft="reference"]')).toBeEnabled();
  await page.goto(release.base+"/lessons/separate-caller/");await id(page,"project-file-picker").selectOption("stats.s");await expect(id(page,"source")).toHaveValue("");
  await fillSource(page,ownStatsLibrary(data));await paused(page);
  await expect(id(page,"stats-registers")).toContainText("Actual a0: 0");await expect(id(page,"stats-output")).toContainText("Actual linked observed result");
  await expect(id(page,"stats-guards")).toContainText("left 0x1122334455667788 · right 0x7766554433221100");await finish(page);
  await page.goto(release.base+"/lessons/debug-statistics/");await expect(id(page,"source")).toHaveValue(/\.error "TODO:/);
  await id(page,"run").click();await expect(id(page,"state-badge")).toHaveText("Error",{timeout:60000});await expect(id(page,"stats-detail")).toBeHidden();
  await fillSource(page,await read("debug-statistics-repaired-starter/lesson.s"));await paused(page);
  await expect(id(page,"stats-output")).toContainText("+0 -5");await expect(page.locator('button[data-chapter-draft="reference"]')).toBeEnabled();
  await fillSource(page,await read("debug-statistics-repaired-empty/lesson.s"));await expect(id(page,"stats-detail")).toBeHidden();await paused(page);await expect(id(page,"stats-registers")).toContainText("s2: 0");
  await finish(page);
 }finally{await release.close();}
});
test("XIV independent decode and conceptual performance answers remain separate from actual current source",async({page,context})=>{
 test.setTimeout(120000);const release=await packagedRelease(context);
 try{
  for(const route of ["decode-trace","performance-explanation"]){
   await page.goto(release.base+"/lessons/"+route+"/");await expect(id(page,"assessment-answers")).toBeHidden();
   await paused(page);await expect(page.locator('[data-live-step="destination"]')).toContainText("Actual t2 = 10");await finish(page);
   await choose(page,"reference");await expect(id(page,"assessment-answers")).toBeVisible();
   await choose(page,"explore");await expect(id(page,"assessment-answers")).toBeHidden();
   await choose(page,"negative");await paused(page);await expect(page.locator('[data-live-step="destination"]')).toContainText("Actual t2 = -12");await finish(page);
  }
 }finally{await release.close();}
});
test("14.6 exact qualified typed starter/zero results and bounded UART; benign own edits are build-only",async({page,context})=>{
 test.setTimeout(120000);const release=await packagedRelease(context);
 try{
  await page.goto(release.base+"/lessons/port-statistics/");await expect(id(page,"source")).toHaveValue("");await expect(id(page,"run")).toBeDisabled();
  await expect(id(page,"port-run-availability")).toContainText("build/export-only");
  await choose(page,"reference");await expect(id(page,"run")).toBeEnabled();await paused(page);
  await expect(id(page,"port-result")).toContainText("Actual literal s0 -5 · s1 7 · s2 5");await expect(id(page,"port-output")).toContainText("+0/+8/+16 -5 · 7 · 5");
  await expect(id(page,"port-load-count")).toContainText("Actual input loads 6 · distinct addresses 5");await expect(id(page,"port-return")).toContainText("s0–s11 all twelve match entry");
  await finish(page);await expect(id(page,"port-uart")).toContainText("hex 30 0a (progress marker only)");
  await choose(page,"ref-empty");await paused(page);await expect(id(page,"port-load-count")).toContainText("Actual input loads 0 · distinct addresses 0");await expect(id(page,"port-result")).toContainText("s0 0 · s1 0 · s2 0");await id(page,"stop").click();await expect(id(page,"port-detail")).toBeHidden();
  await choose(page,"explore");await expect(id(page,"source")).toHaveValue("");
  await fillSource(page,(await read("port-statistics-starter/lesson.s"))+"\n# ordinary annotation\n");await expect(id(page,"run")).toBeDisabled();await expect(id(page,"debug")).toBeDisabled();await expect(id(page,"step")).toBeDisabled();
  if(!await id(page,"project-link").isVisible())await id(page,"workspace-tools-toggle").click();
  await id(page,"project-link").click();await expect(id(page,"state-badge")).toHaveText("Linked",{timeout:60000});await expect(id(page,"run")).toBeDisabled();await expect(id(page,"download-elf")).toBeEnabled();await expect(id(page,"port-detail")).toBeHidden();
 }finally{await release.close();}
});
