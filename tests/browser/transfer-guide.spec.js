// Copyright © 2026 Christopher Snow
import {setTheme} from "./theme-control.js";
import {test,expect} from "@playwright/test";
import {canonical,source,reading,runResult,finish} from "./final-clean-break-actions.js";
import {fillSource} from "./editor-helpers.js";

for(const theme of ["light","dark"])
 test(`directional guide keeps lesson work while its real caller runs in a new project in ${theme}`,async({page})=>{
  test.setTimeout(120000);
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await canonical(page,"carry-overflow");await setTheme(page,theme);
  const code=(await source(page).inputValue())+"\n# saved comparison draft";
  await fillSource(page,code);await runResult(page);
  await expect(reading(page,"t3")).toHaveText("1");await finish(page);
  await page.goto("/using-the-workbench/#arm-comparison");
  const guide=page.locator("#arm-comparison");await expect(guide).toBeVisible();
  await expect(guide).toContainText("NZCV");await expect(guide).toContainText("SLTU");
  await expect(guide).toContainText(/upper 32 bits/);await expect(guide).toContainText(/sign-extends/);
  await expect(guide).toContainText("BLTU/BGEU");await expect(guide).toContainText("ABI");
  await expect(guide).toContainText("does not execute Arm code");
  await expect(guide.locator("#run,#debug,#source")).toHaveCount(0);
  await guide.locator('a[href$="/word-results/"]').click();
  await runResult(page);await expect(reading(page,"t2","hex")).toHaveText("0xffffffff80000000");await finish(page);
  await canonical(page,"compare-same-bits");await runResult(page);
  await expect(reading(page,"t2")).toHaveText("1");await expect(reading(page,"t3")).toHaveText("0");await finish(page);
  await canonical(page,"carry-overflow");await expect(source(page)).toHaveValue(code);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
 });
