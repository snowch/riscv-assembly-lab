import { setTheme } from "./theme-control.js";
// Copyright © 2026 Christopher Snow
import { test, expect } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import {canonical,source,reading,program,addProgram,runResult,finish,copyLesson,activity,pauseProjectResult} from "./final-clean-break-actions.js";
test("custom lesson setup explains its project copy and preserves unapplied fields and saved projects", async ({
  page,
}) => {
  test.setTimeout(90000);
  await canonical(page);const original=addProgram(1,0);
  await fillSource(page,original);await tools(page,"setup");
  await expect(page.locator("#fragment-setup")).toBeHidden();
  await expect(page.locator("#full-program-help")).toContainText("supplies its own initialisation and data");
  // Complete source has no injected initial registers. Setup still keeps a
  // chosen observation (data/stack/result) in the independent project.
  await page.locator("#project-result").selectOption("t2");
  await tools(page,"program");await tools(page,"setup");
  await expect(page.locator("#project-result")).toHaveValue("t2");
  await copyLesson(page);await expect(source(page)).toHaveValue(original);
  const edited=addProgram(81,4);await fillSource(page,edited);
  await pauseProjectResult(page,"t2",85);await finish(page);
  await page.locator("#return-lesson").click();await expect(source(page)).toHaveValue(original);
  await runResult(page);await expect(reading(page,"t2")).toHaveText("1");await finish(page);
  await tools(page,"projects");await expect(page.locator("#project-picker option")).toHaveCount(2);
  await page.reload();await expect(source(page)).toHaveValue(original);
  await tools(page,"projects");await expect(page.locator("#project-picker option")).toHaveCount(2);

});
async function tools(page, name) {
  const toggle = page.locator("#workspace-tools-toggle");
  if ((await toggle.getAttribute("aria-expanded")) !== "true")
    await toggle.click();
  if (name) await page.locator("#tab-" + name).click();
}
async function finished(page) {
  await expect(page.locator("#state-badge")).toHaveText("Finished", {
    timeout: 45000,
  });
}
test("one editor retains lesson drafts and exercise case when projects use real C and assembly builds", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await canonical(page);const example=addProgram(19,23);
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
  await fillSource(page,example);await runResult(page);await expect(reading(page,"t2")).toHaveText("42");
  await copyLesson(page);
  await fillSource(page,program("    li t0, 20\n    li t1, 3\n    sub t2, t0, t1"));
  await pauseProjectResult(page,"t2",17);await finish(page);
  await page.locator("#return-lesson").click();await expect(source(page)).toHaveValue(example);
  await activity(page,"exercise");const exercise=(await source(page).inputValue())+"\n# saved exercise";
  await fillSource(page,exercise);
  await tools(page,"projects");await page.locator("#new-project").click();await page.locator("#new-project-kind").selectOption("c");
  await page.locator("#new-project-form button[type=submit]").click();
  await fillSource(page,"long lesson(long a,long b) { return a * 3 + b; }");
  await tools(page,"setup");await page.locator("#project-inputs").fill("a0 = 7\na1 = 5");
  await page.locator("#setup-form button[type=submit]").click();await page.locator("#run").click();await finished(page);
  await expect(page.locator("#a0-decimal")).toHaveText("26");
  await tools(page,"program");await page.locator("#program-mode").selectOption("instructions");
  await expect(page.locator("#machine-listing")).not.toBeEmpty();
  await expect(page.locator(".source-code-editor")).toBeVisible();
  await page.locator("#return-lesson").click();await expect(source(page)).toHaveValue(exercise);
  await activity(page,"explore");await expect(source(page)).toHaveValue(example);expect(errors).toEqual([]);

});
test("all advanced views share the editor; original and edited memory results come from execution", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/playground/");
  await expect(page.locator("#run")).toBeEnabled();
  const source = await page.locator("#source").inputValue();
  for (const tab of [
    "registers",
    "memory",
    "stack",
    "debugger",
    "program",
    "output",
    "diagnostics",
    "setup",
    "projects",
  ]) {
    await tools(page, tab);
    await expect(page.locator(".source-code-editor")).toBeVisible();
    await expect(page.locator("#source")).toHaveValue(source);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.locator("#new-project").click();
  await page.locator("#new-project-form button[type=submit]").click();
  await fillSource(
    page,
    "la t3, lesson_data\nld t0, 0(t3)\naddi t2, t0, 1\nsd t2, 8(t3)",
  );
  await tools(page, "setup");
  await page.locator("#project-bytes").fill("07 00 00 00 00 00 00 00");
  await page.locator("#setup-form button[type=submit]").click();
  await page.locator("#run").click();
  await finished(page);
  await expect(page.locator("#t2-decimal")).toHaveText("8");
  await tools(page, "memory");
  await expect(page.locator(".memory-byte.changed")).toHaveCount(1);
  await page.locator("#memory-before").click();
  await expect(page.locator(".memory-byte.changed")).toHaveCount(0);
  await page.locator("#memory-after").click();
  await tools(page, "debugger");
  await page.locator("#debug-line").fill("3");
  await page.locator("#debug-add-line").click();
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused", {
    timeout: 45000,
  });
  await expect(page.locator("#t0-decimal")).toHaveText("7");
  await page.locator("#continue").click();
  await finished(page);
  await expect(page.locator("#t2-decimal")).toHaveText("8");
  await tools(page, "memory");
  await setTheme(page, "dark");
  await page.screenshot({
    path: `.artifacts/${info.project.name}-unified-tools.png`,
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
