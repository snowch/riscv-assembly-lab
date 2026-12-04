// Copyright © 2026 Christopher Snow
import { test, expect } from "@playwright/test";
import {fillSource} from "./editor-helpers.js";
import {canonical,source,badge,reading,runResult,finish,selectResult} from "./final-clean-break-actions.js";
import {startChapterActivity} from "./chapter2-actions.js";

test("a valid edited experiment compares the entered prediction with this run", async ({
  page,
}) => {
  await canonical(page,"compare-same-bits");
  const starter=await source(page).inputValue();
  await runResult(page);
  await expect(reading(page,"t2")).toHaveText("1");
  const edited=starter.replace("li t0, -1","li t0, 2");
  await fillSource(page,edited);
  await expect(reading(page,"t2")).toHaveText("—");
  await runResult(page);
  await expect(reading(page,"t2")).toHaveText("0");
  await finish(page);
  await expect(reading(page,"t2")).toHaveText("—");
  await page.reload();
  await expect(source(page)).toHaveValue(edited);
  await runResult(page);
  await expect(reading(page,"t2")).toHaveText("0");
  await page.locator("#stop").click();
  // Predictions are explicit conceptual activities where retained, not an
  // inherited fragment reporter attached to unrelated executable lessons.
  await page.goto("/lessons/precision-binary64-rounding/");
  await page.locator("[data-round-mode]").selectOption("RUP");
  await page.locator("[data-round-predict]").selectOption("upper");
  await page.locator("[data-round-compare]").click();
  await expect(page.locator("[data-round-result]")).toContainText("Correct prediction.");
  await page.locator("[data-round-mode]").selectOption("RNE");
  await expect(page.locator("[data-round-result]")).toBeHidden();
  await expect(page.locator("[data-round-compare]")).toBeDisabled();
});

test("build errors and stopped execution do not leave predictions checking; conceptual permissions remain distinct", async ({page}) => {
  test.setTimeout(120000);
  await canonical(page,"compare-same-bits");
  const starter=await source(page).inputValue();
  await fillSource(page,starter.replace("slt t2, t0, t1","not_an_instruction"));
  await selectResult(page);
  await startChapterActivity(page);
  await expect(badge(page)).toHaveText("Error",{timeout:45000});
  await expect(page.locator("#diagnostic-lines")).not.toBeEmpty();
  await expect(reading(page,"t2")).toHaveText("—");
  await expect(page.locator("#chapter-live-step")).toBeHidden();
  await fillSource(page,starter);
  await runResult(page);
  await page.locator("#stop").click();
  await expect(badge(page)).toHaveText("Stopped");
  await expect(reading(page,"t2")).toHaveText("—");
  await expect(page.locator("#chapter-live-step")).toBeHidden();
  await page.goto("/lessons/guard-page-fault/");
  await expect(page.locator("#run")).toBeEnabled();
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
  await expect(page.locator("#positive-xi-value")).toHaveText("Actual a4 value 5");
  await expect(page.locator(".xi-classification")).toContainText("These are model assumptions, not observed flags");
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
  await expect(page.locator("#positive-xi-value")).toBeHidden();
  const original=await page.locator("#source").inputValue();
  await fillSource(page,original.replace(".dword 7,-3,12,0,5",".dword 7,-3,12,0,9"));
  await expect(page.locator("#positive-xi-value")).toBeHidden();
  await page.locator("#run").click();
  await expect(page.locator("#positive-xi-value")).toHaveText("Actual a4 value 9",{timeout:60000});
  await page.locator("#stop").click();
  await expect(page.locator("#state-badge")).toHaveText("Stopped");
  await expect(page.locator("#positive-xi-value")).toBeHidden();
});
