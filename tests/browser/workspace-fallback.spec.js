// Copyright © 2026 Christopher Snow
import { openTools } from "./editor-helpers.js";
import { test, expect } from "@playwright/test";

test("the modal workspace fallback returns to the lesson and complete program", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "fullscreenEnabled", { get: () => false });
  });
  await page.goto("/lessons/add-subtract/");
  await expect(page.locator("#run")).toBeEnabled();
  await openTools(page,"setup");
  const source = await page.locator("#source").inputValue();
  const toggle = page.getByRole("button", {
    name: "Expand workspace",
    exact: true,
  });
  await toggle.click();
  await expect(page.locator(".workbench-dialog")).toHaveJSProperty(
    "open",
    true,
  );
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
  await expect(page.locator("#fullscreen-workspace")).toHaveText(
    "Return to lesson",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".workbench-dialog")).toHaveJSProperty(
    "open",
    false,
  );
  await expect(toggle).toBeFocused();
  await expect(page.locator("#source")).toHaveValue(source);
  await toggle.click();
  await page.locator(".lab-help > summary").click();
  await page.locator('.lab-help a[href="#complete-program"]').click();
  await expect(page.locator(".workbench-dialog")).toHaveJSProperty(
    "open",
    false,
  );
  await expect(page.locator(".source-code-editor .cm-content")).toBeFocused();
  await expect(page.locator("#source-editor")).toBeInViewport();
  await expect(page.locator("#source")).toHaveValue(source);
  // The canonical lesson already shows its complete program in the editor.
  // Retain the actual complete-program guide assertion for the existing
  // Playground fragment example that still generates an explicit program.
  await page.goto("/playground/");
  await expect(page.locator("#run")).toBeEnabled();
  const fragment=await page.locator("#source").inputValue();
  await openTools(page,"setup");
  await page.locator("#fullscreen-workspace").click();
  await page.locator(".lab-help > summary").click();
  await page.locator('.lab-help a[href="#complete-program"]').click();
  await expect(page.locator(".workbench-dialog")).toHaveJSProperty("open",false);
  await expect(page.locator("#complete-program > summary")).toBeFocused();
  await expect(page.locator("#complete-source")).toBeInViewport();
  await expect(page.locator("#source")).toHaveValue(fragment);
});
