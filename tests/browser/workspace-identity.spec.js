// Copyright © 2026 Christopher Snow
import { test, expect } from "@playwright/test";
import { openTools } from "./editor-helpers.js";

import {canonical,activity} from "./final-clean-break-actions.js";
for (const fallback of [false, true]) {
  test(`lesson and project identity survives ${fallback ? "modal" : "native"} fullscreen`, async ({
    page,
  }) => {
    if (fallback)
      await page.addInitScript(() =>
        Object.defineProperty(document, "fullscreenEnabled", {
          configurable: true,
          value: false,
        }),
      );
    await canonical(page);
    await expect(page.locator("#workspace-kind")).toHaveText(
      "Lesson workspace",
    );
    await expect(page.locator("#workspace-name")).toHaveText(
      "Add, subtract and keep the bits that fit",
    );
    await expect(page.locator("#project-origin")).toBeEmpty();
    await activity(page,"exercise");
    await expect(page.locator('[data-chapter-draft="exercise"]')).toBeDisabled();
    await expect(page.locator("#workspace-kind")).toHaveText(
      "Lesson workspace",
    );
    await expect(page.locator(".workspace-identity")).toBeHidden();
    await openTools(page,"setup");
    await page.locator("#fullscreen-workspace").click();
    await expect(page.locator(".workbench-dialog")).toHaveJSProperty("open",true);
    await expect(page.locator(".workbench-dialog #workspace-name")).toHaveText(
      "Add, subtract and keep the bits that fit · exercise",
    );
    await expect(page.locator("#editor-context")).toHaveText("Independent exercise");
    await page.locator("#fullscreen-workspace").click();
    await expect(page.locator("#open-playground")).toHaveCount(0);
    await openTools(page, "projects");
    await expect(page.locator("#project-picker")).toBeEnabled();

    await page.goto("/playground/");
    await expect(page.locator("#run")).toBeEnabled();
    await expect(page.locator("#workspace-kind")).toHaveText(
      "Playground project",
    );
    await expect(page.locator("#workspace-name")).toHaveText(
      "Register addition",
    );
    await expect(page.locator("#project-origin")).toBeHidden();
    await page.locator("#fullscreen-workspace").click();
    await expect(page.locator(".workbench-dialog #workspace-kind")).toHaveText(
      "Playground project",
    );
    await expect(page.locator(".workbench-dialog #workspace-name")).toHaveText(
      "Register addition",
    );
    await page.locator("#fullscreen-workspace").click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}

test("sticky project identity follows names and origins without changing source", async ({
  page,
}) => {
  await page.goto("/playground/");
  await expect(page.locator("#run")).toBeEnabled();
  await openTools(page, "projects");
  await page.locator(".project-examples > summary").click();
  await page.locator("#project-example").selectOption("example-array-indexing");
  await page.locator("#open-example").click();
  await expect(page.locator("#workspace-name")).toHaveText(
    "Array indexing, sum, minimum and maximum",
  );
  const original = await page.locator("#project-picker").inputValue();
  const source = await page.locator("#source").inputValue();
  const back = page.locator("#project-origin a");
  await expect(back).toHaveText("Back to source lesson");
  await expect(back).toHaveAttribute("href", "../lessons/array-indexing/");
  await expect(back).toHaveAttribute("target", "_blank");
  await expect(back).toHaveAccessibleName(
    "Back to source lesson: Array indexing, sum, minimum and maximum (new tab)",
  );
  await openTools(page, "projects");
  await page.locator(".project-actions > summary").click();
  const name = "<img src=x> " + "Independent sensor experiment ".repeat(2);
  await page.locator("#project-name").fill(name);
  await page.locator("#project-name").press("Enter");
  await expect(page.locator("#workspace-name")).toHaveText(name.trim());
  await expect(page.locator("#workspace-name")).toHaveAttribute(
    "title",
    name.trim(),
  );
  await expect(page.locator("#workspace-name img")).toHaveCount(0);
  await expect(page.locator("#source")).toHaveValue(source);
  await openTools(page, "projects");
  await page.locator(".project-actions > summary").click();
  await openTools(page, "projects");
  await page.locator(".project-examples > summary").click();
  await page.locator("#project-example").selectOption("example-hello-world");
  await page.locator("#open-example").click();
  await expect(page.locator("#workspace-name")).toHaveText("Hello World");
  await expect(page.locator("#project-origin")).toBeHidden();
  await openTools(page, "projects");
  await page.locator("#project-picker").selectOption(original);
  await expect(page.locator("#workspace-name")).toHaveText(name.trim());
  await expect(back).toHaveAttribute("href", "../lessons/array-indexing/");
  await expect(page.locator("#source")).toHaveValue(source);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
