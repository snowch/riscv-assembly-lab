// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "./editor-helpers.js";

const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");

test("restores the real xv6 checkpoint for successive edited programs", async ({ page }) => {
  await page.goto("/lessons/hello-world/");
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#console")).toHaveText("Hello, RISC-V!");
  await expect(page.locator("#serial")).toContainText("init: starting sh");
  await expect(page.locator("#serial")).not.toContainText("xv6 kernel is booting");
  await fillSource(page, starter.replace("Hello, RISC-V!", "Restored cleanly!"));
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#console")).toHaveText("Restored cleanly!");
  await expect(page.locator("#serial")).not.toContainText("xv6 kernel is booting");
  await page.screenshot({path: `.artifacts/xv6-checkpoint-${test.info().project.name}.png`, fullPage: true});
});

test("missing snapshot falls back to real cold boot, not a fabricated result", async ({ page, context }) => {
  // Playwright cannot intercept SharedWorker subresource requests in Chromium.
  // Use the supported per-window host so the checkpoint fetch can be failed.
  await page.addInitScript(() => { globalThis.SharedWorker = undefined; });
  await context.route("**/images/boot-checkpoint.bin", route => route.abort());
  await page.goto("/lessons/hello-world/");
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#console")).toHaveText("Hello, RISC-V!");
  await expect(page.locator("#serial")).toContainText("xv6 kernel is booting");
});

test("course debugger restores the checkpoint and steps actual instructions", async ({ page }) => {
  await page.goto("/lessons/meet-the-machine/");
  const step = page.locator("#step");
  await step.click();
  await expect(page.locator('[data-machine="pc"]')).toHaveText(/^0x[0-9a-f]+$/, { timeout: 45000 });
  await expect(page.locator("#serial")).toContainText("init: starting sh");
  await expect(page.locator("#serial")).not.toContainText("xv6 kernel is booting");
  const entry = BigInt(await page.locator('[data-machine="pc"]').textContent());
  await step.click();
  await expect(page.locator('[data-machine="t0"]')).toHaveText("3");
  await expect(page.locator('[data-machine="pc"]')).toHaveText("0x" + (entry + 4n).toString(16).padStart(16,"0"));
  await page.locator("#stop").click();
  await expect(page.locator('[data-machine="pc"]')).toHaveText("—");
});
