// Copyright © 2026 Christopher Snow
// Current common Hello draft, reset and undo behavior.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "./editor-helpers.js";

const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const oldDraft = starter.replace("Hello, RISC-V!", "First draft") + "\n# preserved note\n";
const newDraft = starter.replace("Hello, RISC-V!", "Common controller draft") + "\n# new note\n";
const draft = "riscv-assembly-lab:hello-world:explore:v2";
const undo = draft + ":previous";
const fixtureRoute = "/lessons/hello-world/";

async function storage(page, key) {
  return page.evaluate(key => localStorage.getItem(key), key);
}
async function ready(page, expected) {
  await expect(page.locator("#source")).toHaveValue(expected);
  await expect(page.locator("#run")).toBeEnabled();
}
async function restore(page, label) {
  const button = page.getByRole("button", { name: label, exact: true });
  if (!(await button.isVisible())) await page.locator("#workspace-tools-toggle").click();
  await button.click();
}

test("current Hello uses one source and undo record, including actual complete execution", async ({page}) => {
  test.setTimeout(120000);
  await page.goto(fixtureRoute);
  await ready(page, starter);
  await fillSource(page, oldDraft);
  await restore(page, "Restore starter");
  await ready(page, starter);
  expect(await storage(page, draft)).toBe(starter);
  expect(await storage(page, undo)).toBe(oldDraft);
  // Reload the same current release to check its saved source and undo.
  await page.goto(fixtureRoute);
  await ready(page, starter);
  await restore(page, "Undo restore");
  await ready(page, oldDraft);
  expect(await storage(page, draft)).toBe(oldDraft);
  expect(await storage(page, undo)).toBeNull();
  await page.reload();
  await ready(page, oldDraft);
  await fillSource(page, newDraft);
  await expect.poll(() => storage(page, draft)).toBe(newDraft);
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout:60000});
  await expect(page.locator("#console")).toHaveJSProperty("textContent", "Common controller draft\n");
  await restore(page, "Restore starter");
  await ready(page, starter);
  expect(await storage(page, undo)).toBe(newDraft);
  // Reopen the current route to verify the second undo record.
  await page.goto(fixtureRoute);
  await ready(page, starter);
  await restore(page, "Undo restore");
  await ready(page, newDraft);
  await page.reload();
  await ready(page, newDraft);
  expect(await storage(page, undo)).toBeNull();
});

test("an intentionally empty current draft is preserved and is a valid undo value", async ({page}) => {
  await page.goto(fixtureRoute);
  await ready(page, starter);
  await fillSource(page, "");
  await expect.poll(() => storage(page, draft)).toBe("");
  await page.goto(fixtureRoute);
  await ready(page, "");
  await restore(page, "Restore starter");
  await ready(page, starter);
  expect(await storage(page, undo)).toBe("");
  await page.reload();
  await ready(page, starter);
  await restore(page, "Undo restore");
  await ready(page, "");
  expect(await storage(page, draft)).toBe("");
  expect(await storage(page, undo)).toBeNull();
  await page.goto(fixtureRoute);
  await ready(page, "");
});
