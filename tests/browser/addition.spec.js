import { setTheme } from "./theme-control.js";
import { fillSource, selectedSource } from "./editor-helpers.js";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

import { chooseChapterBreakpoint, startChapterActivity } from "./chapter2-actions.js";

import {canonical,selectResult,activity} from "./final-clean-break-actions.js";
const starter = await readFile(new URL("../../content/chapter-2/add-subtract.s", import.meta.url), "utf8");
const reading = (page,reg,type="signed") => page.locator(`[data-number-register="${reg}"] [data-read="${type}"]`);

// Keep the historical regression identity, but exercise the accepted complete
// source instead of asserting a hidden fragment wrapper or reporter.
test("focused lesson executes three editable lines and exposes the complete program", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/lessons/add-subtract/");
  await expect(page.locator("#debug")).toBeEnabled();
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(reading(page,"t2")).toHaveText("—");
  await expect(page.locator("#complete-source")).not.toBeVisible();
  await chooseChapterBreakpoint(page,"chapter-breakpoint");
  await page.locator(".build-toolbar button.primary").scrollIntoViewIfNeeded();
  await expect(page.locator(".build-toolbar button.primary")).toBeInViewport();
  await startChapterActivity(page);
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(reading(page,"t0")).toHaveText("7");
  await expect(reading(page,"t1")).toHaveText("5");
  await expect(reading(page,"t2")).toHaveText("12");
  await expect(page.locator("#chapter-live-step")).toBeVisible();
  await page.screenshot({path:`.artifacts/${info.project.name}-addition-light.png`,fullPage:true,animations:"disabled"});
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await expect(reading(page,"t2")).toHaveText("—");
  await expect(page.locator("#complete-program")).toBeHidden();
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button",{name:"Download code",exact:true}).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("lesson.s");
  expect(await readFile(await download.path(),"utf8")).toBe(starter);
  const edited=starter.replace("li t0, 7","li t0, 19").replace("li t1, 5","li t1, 23");
  await fillSource(page,edited);
  await expect(page.locator("#chapter-live-step")).toBeHidden();
  await expect(page.locator("#source")).toHaveValue(edited);
  await expect(reading(page,"t2")).toHaveText("—");
  await chooseChapterBreakpoint(page,"chapter-breakpoint");
  await startChapterActivity(page);
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(reading(page,"t2")).toHaveText("42");
  await fillSource(page,edited.replace("add t2, t0, t1","sub t2, t0, t1"));
  await chooseChapterBreakpoint(page,"chapter-breakpoint");
  await startChapterActivity(page);
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(reading(page,"t2")).toHaveText("-4");
  await setTheme(page,"dark");
  await page.screenshot({path:`.artifacts/${info.project.name}-addition-dark.png`,fullPage:true,animations:"disabled"});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await expect(reading(page,"t2")).toHaveText("—");
  expect(errors).toEqual([]);
});

test("lesson errors point to the editable line and missing reports stay empty", async ({
  page,
}) => {
  // The retired fragment report is replaced by a visible linked result
  // checkpoint on the canonical complete program. No stale readings.
  await canonical(page);
  const starter=await page.locator("#source").inputValue();
  const bad=starter.replace("add t2, t0, t1","wrong_instruction t2, t0, t1");
  const line=bad.split("\n").findIndex(x=>x.includes("wrong_instruction"))+1;
  await fillSource(page,bad);
  await selectResult(page);
  await startChapterActivity(page);
  await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:45000});
  await expect(page.locator("#diagnostic-lines")).toContainText(`lesson.s:${line}: Error`);
  await page.locator(".diagnostic-link").click();
  expect(await selectedSource(page)).toContain("wrong_instruction t2, t0, t1");
  await expect(reading(page,"t2")).toHaveText("—");
  await activity(page,"exercise");
  const exercise=await page.locator("#source").inputValue();
  await fillSource(page,exercise.replace("inspect_result:","not_the_result:"));
  await page.getByRole("button",{name:"Run to result",exact:true}).click();
  await expect(page.locator("#run-status")).toContainText("No unique linked inspect_result",{timeout:45000});
  await expect(page.locator("#chapter-live-step")).toBeHidden();
  await expect(reading(page,"t2")).toHaveText("—");
  await page.goto("/lessons/hello-world/");
  await expect(page.locator("#source")).toHaveValue(/Hello, RISC-V!/);
});
