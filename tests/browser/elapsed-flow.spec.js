// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {fillSource} from "./editor-helpers.js";
import {canonical,activity,program,reading,runResult,finish} from "./final-clean-break-actions.js";
test("elapsed time keeps the native subtraction and its readings together",async({page})=>{
 test.setTimeout(120000);
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await canonical(page,"carry-overflow");await activity(page,"elapsed");
 await expect(page.locator("#counter-wrap")).toHaveCount(0);
 await expect(page.locator("#chapter-elapsed")).toContainText("fewer than 2^64 ticks elapsed");
 for(const [then,now,result] of [["0xfffffffffffffff0",0,"16"],[40,53,"13"],[40,40,"0"],["0xfffffffffffffffd",3,"6"]]){
  await fillSource(page,program(`    li t0, ${then}\n    li t1, ${now}\n    sub t2, t1, t0`));
  await runResult(page);await expect(reading(page,"t2")).toHaveText(result);await finish(page);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
