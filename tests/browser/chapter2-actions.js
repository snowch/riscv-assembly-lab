// Copyright © 2026 Christopher Snow
import {expect} from "@playwright/test";
import {openTools} from "./editor-helpers.js";

// Use the actual visible action for the selected complete-source activity.
// Optional manual breakpoint changes go through the real Tools disclosure.
export async function startChapterActivity(page) {
  const shell=await page.locator("#workbench").getAttribute("data-reference-shell");
  const run=page.locator("#run"),debug=page.locator("#debug");
  if(shell==="result"&&await run.isVisible()) {
    await expect(run).toHaveText("Run to result");
    await run.press("Enter");
  } else {
    if(!await debug.isVisible())await openTools(page,"debugger");
    await expect(debug).toBeVisible();
    await debug.press("Enter");
  }
}
export async function chooseChapterBreakpoint(page,id) {
  const toggle=page.locator("#workspace-tools-toggle"),control=page.locator("#"+id);
  if(await control.isVisible()){await control.check();return;}
  const wasOpen=await toggle.getAttribute("aria-expanded")==="true";
  await openTools(page,"debugger");
  await expect(control).toBeVisible();
  await control.check();
  if(!wasOpen)await toggle.click();
}
