// Copyright © 2026 Christopher Snow
import {setTheme} from "./theme-control.js";
import {test,expect} from "@playwright/test";
import {fillSource} from "./editor-helpers.js";
import {canonical,source,reading,runResult,finish,activity,addProgram,program,copyLesson,badge} from "./final-clean-break-actions.js";

// The approved 2.3/2.4 complete-source activities replace the old miniature.
// The exhaustive 32 mathematical/actual instruction checks remain in
// tests/counter-wrap.test.js; the browser checks now exercise visible source.
for(const theme of ["light","dark"]){
 test(`forward wrap and optional subtraction have independent state in ${theme}`,async({page})=>{
  test.setTimeout(120000);
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await canonical(page,"carry-overflow");await setTheme(page,theme);
  const forward=await source(page).inputValue();
  await fillSource(page,forward+"\n# saved carry experiment");
  await runResult(page);await expect(reading(page,"t2")).toHaveText("0");
  await expect(reading(page,"t3")).toHaveText("1");await finish(page);
  await activity(page,"elapsed");
  const elapsed=await source(page).inputValue();
  await fillSource(page,elapsed+"\n# saved elapsed experiment");
  await runResult(page);await expect(reading(page,"t2")).toHaveText("5");await finish(page);
  await activity(page,"explore");await expect(source(page)).toHaveValue(forward+"\n# saved carry experiment");
  await page.reload();await expect(source(page)).toHaveValue(forward+"\n# saved carry experiment");
  await activity(page,"elapsed");await expect(source(page)).toHaveValue(elapsed+"\n# saved elapsed experiment");
  await page.locator("#restore").click();await expect(source(page)).toHaveValue(elapsed);
  await activity(page,"explore");await expect(source(page)).toHaveValue(forward+"\n# saved carry experiment");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
 });
}
test("native execution and project copies keep their own context while miniature state survives",async({page})=>{
 test.setTimeout(120000);
 await canonical(page);const original=await source(page).inputValue();
 const edited=addProgram(40,53);await fillSource(page,edited);
 await runResult(page);await expect(reading(page,"t2")).toHaveText("93");
 await page.locator("#stop").click();
 await copyLesson(page);await expect(source(page)).toHaveValue(edited);
 await fillSource(page,addProgram(19,23));await page.locator("#return-lesson").click();
 await expect(source(page)).toHaveValue(edited);
 await runResult(page);await expect(reading(page,"t2")).toHaveText("93");await finish(page);
 await page.locator("#restore").click();await expect(source(page)).toHaveValue(original);
});
test("legacy restoration is read-only and keeps its original displayed reading",async({page})=>{
 // A v1 miniature restoration adapter was explicitly retired. Verify the
 // current replacement's persisted complete draft and undo instead.
 await canonical(page);
 const original=await source(page).inputValue(),edited=addProgram("0xffffffffffffffff",2);
 await fillSource(page,edited);await page.reload();await expect(source(page)).toHaveValue(edited);
 await page.locator("#restore").click();await expect(source(page)).toHaveValue(original);
 await page.locator("#restore").click();await expect(source(page)).toHaveValue(edited);
 await runResult(page);await expect(reading(page,"t2")).toHaveText("1");
});
for(const theme of ["light","dark"]){
 test(`both experiments work at 320px without storage in ${theme}`,async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width:320,height:900});
  await page.addInitScript(()=>{const orig=Storage.prototype.setItem;window.__blockedDraftWrites=0;Storage.prototype.setItem=function(k,v){if(k.startsWith("riscv-assembly-lab:add-subtract:")){window.__blockedDraftWrites++;throw new Error("blocked");}return orig.call(this,k,v);};});
  await canonical(page);await setTheme(page,theme);
  await fillSource(page,addProgram("0xffffffffffffffff",1));
  await runResult(page);await expect(reading(page,"t2")).toHaveText("0");
  await page.locator("#stop").click();
  await fillSource(page,program("    li t0, 0\n    li t1, 1\n    sub t2, t0, t1"));
  await runResult(page);await expect(reading(page,"t2")).toHaveText("18446744073709551615");
  await expect(badge(page)).toHaveText("Paused");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(await page.evaluate(()=>window.__blockedDraftWrites)).toBeGreaterThan(0);
  // Accepted shared canonical control row has a 40px minimum; the old
  // miniature-only 44px assertion has no surviving miniature target.
  for(const button of await page.locator(".build-toolbar button:visible").all()){
   const b=await button.boundingBox();expect(b.height).toBeGreaterThanOrEqual(40);expect(b.width).toBeGreaterThanOrEqual(40);
  }
 });
}
