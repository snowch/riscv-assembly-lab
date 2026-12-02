// Copyright © 2026 Christopher Snow
import {
  fillSource,
  openTools,
} from "./editor-helpers.js";
import { test, expect } from "@playwright/test";

const height = (locator) =>
  locator.evaluate((el) => el.getBoundingClientRect().height);
const ready = async (page, lesson = "add-subtract") => {
  await page.goto(`/lessons/${lesson}/`);
  await expect(page.locator("#source")).toBeEnabled();
};

test("the editor fits drafts, restores and activity changes without losing code", async ({
  page,
}) => {
  await ready(page,"read-bits");
  const source = page.locator("#source"),
    editor = page.locator("#source-editor");
  const starter = await source.inputValue(),
    small = await height(editor);
  // Complete source is intentionally visible, with a bounded compact editor.
  expect(small).toBeGreaterThanOrEqual(220);
  expect(small).toBeLessThan(360);
  const body=Array.from({ length: 30 }, (_, i) => `addi t0, t0, ${i}`).join("\n");
  const long=starter.replace("inspect_result:",body+"\ninspect_result:");
  await fillSource(page, long);
  expect(await height(editor)).toBeGreaterThan(small);
  expect(await height(editor)).toBeLessThanOrEqual(360);
  await page.locator("#restore").click();
  await expect(source).toHaveValue(starter);
  expect(await height(editor)).toBe(small);
  await page.getByRole("button", { name: "Undo restore", exact: true }).click();
  await expect(source).toHaveValue(long);
  const workingHeight = await height(editor);
  await page.locator('#chapter-exercise [data-chapter-draft="exercise"]').click();
  await expect(source).toHaveValue(starter.replace("0x2a","0x2f").replace("0x10","10"));
  // Current source supplies its own initial values; cases are visible to the learner.
  await expect(page.locator("#chapter-active-task")).toContainText("Add hexadecimal 0x10 to t0");
  await expect(page.locator("#chapter-active-cases")).toContainText("0x2f");
  await expect(page.locator("#source-editor")).toBeVisible();
  await page.locator('#chapter-draft-controls [data-chapter-draft="explore"]').click();
  expect(await height(editor)).toBe(workingHeight);
  await expect(source).toHaveValue(long);
  await page.reload();
  await expect(source).toHaveValue(long);
  expect(await height(editor)).toBeGreaterThan(small);
  await openTools(page,"setup");
  const toggle = page.locator("#expand-editor");
  const compact = await height(editor);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveText("Collapse editor");
  await expect(toggle).toBeFocused();
  expect(await height(editor)).toBeGreaterThan(compact);
  await expect(source).toHaveValue(long);
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveText("Expand editor");
  expect(await height(editor)).toBe(compact);
  await expect(source).toHaveValue(long);
  await page.locator(".cm-scroller").evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const lastRow = page.getByRole("button", {
    name: `Set breakpoint at source line ${long.split("\n").findIndex(line=>line==="addi t0, t0, 29")+1}`,
    exact: true,
  });
  await expect(lastRow).toBeVisible();
  const codeLine = page
    .locator(".cm-line")
    .filter({ hasText: /^addi t0, t0, 29$/ });
  await expect
    .poll(async () =>
      Math.abs(
        (await lastRow.boundingBox()).y - (await codeLine.boundingBox()).y,
      ),
    )
    .toBeLessThanOrEqual(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("resizing keeps breakpoint rows aligned and help opens the complete program", async ({
  page,
}) => {
  await ready(page);
  const divider = page.locator("#workspace-divider");
  const panel = page.locator(".editor-panel");
  for (const width of [800, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    if (width > 950) {
      await expect(divider).toBeVisible();
      expect((await divider.boundingBox()).width).toBe(10);
      const before = (await panel.boundingBox()).width;
      await divider.press("ArrowRight");
      await expect.poll(async () => (await panel.boundingBox()).width).toBeGreaterThan(before);
      await divider.press("ArrowLeft");
    } else {
      await expect(divider).toBeHidden();
    }
    await expect
      .poll(() =>
        page.locator("#source-editor").evaluate((el) => {
          const source = el.querySelector("textarea"),
            style = getComputedStyle(el.querySelector(".cm-content"));
          const content =
            source.value.split("\n").length * parseFloat(style.lineHeight) +
            parseFloat(style.paddingTop) +
            parseFloat(style.paddingBottom) +
            2;
          return (
            Math.abs(
              parseFloat(el.style.getPropertyValue("--editor-content-height")) -
                content,
            ) < 1
          );
        }),
      )
      .toBe(true);
    const row = page.getByRole("button", {
      name: "Set breakpoint at source line 2",
      exact: true,
    });
    const lineHeight = await page
      .locator(".cm-content")
      .evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
    // CodeMirror estimates offscreen rows, then measures them when visible.
    await row.scrollIntoViewIfNeeded();
    await expect.poll(() => height(row)).toBeCloseTo(lineHeight, 1);
    if (width === 390) expect(await height(row)).toBeGreaterThanOrEqual(22);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await expect(page.locator(".lab-help")).toHaveJSProperty("open", false);
  // The canonical addition starter has explicit inputs in its complete source.
  const code=await page.locator("#source").inputValue();
  expect(code).toContain("li t0, 7");
  expect(code).toContain("li t1, 5");
  await openTools(page,"setup");
  await page.getByText("How this lab works", { exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".lab-help")).toHaveJSProperty("open", true);
  await page.locator("#fullscreen-workspace").click();
  await page.locator('.lab-help a[href="#complete-program"]').click();
  await expect(page.locator(".workbench-dialog")).toHaveJSProperty("open",false);
  await expect(page.locator(".source-code-editor .cm-content")).toBeFocused();
  await expect(page.locator("#source-editor")).toBeInViewport();
  // The approved compact canonical line height is 22px. Retain the larger
  // touch-row check on the real standalone editor where it is still a feature.
  await page.setViewportSize({width:390,height:1000});
  await page.goto("/playground/");
  await expect(page.locator("#source")).toBeEnabled();
  const touchRow=page.getByRole("button",{name:"Set breakpoint at source line 2",exact:true});
  await touchRow.scrollIntoViewIfNeeded();
  expect(await height(touchRow)).toBeGreaterThanOrEqual(44);
});

test("expanding a paused editor preserves the machine, breakpoint and source", async ({
  page,
}) => {
  await ready(page,"add-inside-processor");
  const source = await page.locator("#source").inputValue();
  await openTools(page,"setup");
  await page
    .getByRole("button", {
      name: "Set breakpoint at source line 5",
      exact: true,
    })
    .click();
  await page.locator("#step").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused", {
    timeout: 45000,
  });
  const pc = await page.locator("#step-location").textContent();
  const initialHeight = await height(page.locator("#source-editor"));
  const initialT0=await page.locator("#t0-decimal").textContent();
  expect(initialT0).toMatch(/^-?\d+$/);
  await openTools(page,"setup");
  await page.locator("#expand-editor").click();
  await expect(page.locator("#source")).toHaveValue(source);
  await expect(page.locator("#step-location")).toHaveText(pc);
  // Complete program does not hide register initialization in a wrapper.
  await expect(page.locator("#t0-decimal")).toHaveText(initialT0);
  await expect(
    page.getByRole("button", {
      name: "Remove breakpoint at source line 5",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.locator("#expand-editor").click();
  await page.locator("#step").click();
  await expect(page.locator("#t0-decimal")).toHaveText("7");
  expect(await height(page.locator("#source-editor"))).toBe(initialHeight);
  await page.locator("#step").click();
  await expect(page.locator("#t1-decimal")).toHaveText("5");
  await page.locator("#step").click();
  await expect(page.locator("#t2-decimal")).toHaveText("12");
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {
    timeout: 45000,
  });
});
