import { setTheme } from "./theme-control.js";
// Copyright © 2026 Christopher Snow
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { openTools } from "./editor-helpers.js";

const addition = await readFile(new URL("../../content/chapter-2/add-subtract.s", import.meta.url),"utf8");

test("the optional guide is readable and uses the actual addition source without changing progress", async ({
  page,
}, info) => {
  const widths = info.project.name === "desktop" ? [1440, 800] : [390];
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem("riscv-assembly-lab:complete:v1", '["add-subtract"]'),
  );
  const savedDraft = addition.replace("li t0, 7","li t0, 99");
  await page.evaluate(
    (draft) =>
      localStorage.setItem("riscv-assembly-lab:add-subtract:explore:v2", draft),
    savedDraft,
  );
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of widths)
    for (const theme of ["light", "dark"]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/using-the-workbench/");
      await setTheme(page, theme);
      await expect(page.locator("h1")).toHaveText("Using the workbench");
      await expect(
        page.locator('pre[aria-label="Addition example"]'),
      ).toHaveText(addition);
      await expect(page.locator("#lesson-complete")).toHaveCount(0);
      await expect(page.locator(".cm-content")).toHaveCount(0);
      expect(
        await page.evaluate(() =>
          localStorage.getItem("riscv-assembly-lab:complete:v1"),
        ),
      ).toBe('["add-subtract"]');
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await expect(
        page.getByRole("link", {
          name: "Open the addition workbench",
          exact: true,
        }),
      ).toHaveAttribute("href", "../lessons/add-subtract/#workbench");
      await page
        .getByRole("link", {
          name: "Use familiar editing controls",
          exact: true,
        })
        .focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("#keyboard-shortcuts")).toBeInViewport();
      const small = await page.evaluate(() => {
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
          ),
          issues = [];
        let node;
        while ((node = walker.nextNode()))
          if (
            node.textContent.trim() &&
            node.parentElement.getClientRects().length &&
            parseFloat(getComputedStyle(node.parentElement).fontSize) < 11
          )
            issues.push(node.textContent);
        return issues;
      });
      expect(small).toEqual([]);
    }
  expect(errors).toEqual([]);
  await page
    .getByRole("link", { name: "Open the addition workbench", exact: true })
    .click();
  await expect(page.locator("#run")).toBeEnabled();
  await expect(page.locator("#source")).toHaveValue(savedDraft);
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(addition);
  await page.getByRole("button", { name: "Undo restore", exact: true }).click();
  await expect(page.locator("#source")).toHaveValue(savedDraft);
  await expect(page.locator("#lesson-complete")).toBeChecked();
});

test("guide entry links work and help opens a new tab without disturbing a paused example", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator('.course-introduction a[href="./using-the-workbench/"]')
    .click();
  await expect(page.locator("h1")).toHaveText("Using the workbench");
  await page
    .getByRole("link", { name: "Start with addition", exact: true })
    .click();
  await expect(page.locator("#run")).toBeEnabled();
  await expect(
    page.locator('.optional-guide a[href="../../using-the-workbench/"]'),
  ).toBeVisible();
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused", {
    timeout: 45000,
  });
  const pc = await page.locator("#step-location").textContent();
  const source = await page.locator("#source").inputValue();
  await openTools(page,"setup");
  await page.locator(".lab-help > summary").click();
  const popup = page.waitForEvent("popup");
  await page.locator('.lab-help a[href="../../using-the-workbench/"]').click();
  const guide = await popup;
  await expect(guide.locator("h1")).toHaveText("Using the workbench");
  await expect(page.locator("#state-badge")).toHaveText("Paused");
  await expect(page.locator("#step-location")).toHaveText(pc);
  await expect(page.locator("#source")).toHaveValue(source);
  await expect(page.locator("#complete-program")).toHaveJSProperty(
    "open",
    false,
  );
  await guide.close();
  // In the compact canonical lesson, the full source is already visible and
  // the duplicate listing link is hidden outside expanded workspace mode.
  await page.locator("#fullscreen-workspace").click();
  await page.locator('.lab-help a[href="#complete-program"]').click();
  await expect(page.locator(".workbench-dialog")).toHaveJSProperty("open",false);
  await expect(page.locator("#state-badge")).toHaveText("Paused");
  await expect(page.locator("#step-location")).toHaveText(pc);
  await expect(page.locator("#source")).toHaveValue(source);
  await expect(page.locator(".source-code-editor .cm-content")).toBeFocused();
  await expect(page.locator("#source-editor")).toBeInViewport();
  await page.locator("#step").click();
  await expect(page.locator("#t2-decimal")).toHaveText("12");
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {
    timeout: 45000,
  });
  await page.goto("/lessons/hello-world/");
  await page
    .getByText("Browser build, limits and debugging tools", { exact: true })
    .click();
  await expect(
    page.locator('details.explanation[open] a[href="../../using-the-workbench/"]'),
  ).toHaveAttribute("target", "_blank");
});
