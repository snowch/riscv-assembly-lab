// Copyright © 2026 Christopher Snow
// Exercise the legacy controller and the actual common Hello route with the same stored draft.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "./editor-helpers.js";

const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const oldDraft = starter.replace("Hello, RISC-V!", "Legacy draft") + "\n# preserved note\n";
const newDraft = starter.replace("Hello, RISC-V!", "Common controller draft") + "\n# new note\n";
const legacy = "riscv-assembly-lab:hello-source:v1";
const legacyUndo = legacy + ":undo-restore";
const unneededCopy = "riscv-assembly-lab:hello-world:explore:v2";
const fixtureRoute = "/lessons/hello-world/";

// Serve the unchanged legacy template only for the explicit legacy test URL.
// Both pages still use their real controllers, worker and persistent storage.
const legacyRoute = "/lessons/hello-world/?legacy-test=1";
async function legacyFixture(page) {
  const html = await readFile(new URL("../../content/opening/hello-world.html", import.meta.url), "utf8");
  await page.route("**/lessons/hello-world/?legacy-test=1", route => route.fulfill({contentType:"text/html", body:html}));
}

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

test("legacy and common Hello controller share one source and undo record, including actual complete execution", async ({page}) => {
  test.setTimeout(120000);
  await legacyFixture(page);
  await page.goto(legacyRoute);
  await ready(page, starter);
  await fillSource(page, oldDraft);
  await restore(page, "Restore starter");
  await ready(page, starter);
  expect(await storage(page, legacy)).toBe(starter);
  expect(await storage(page, legacyUndo)).toBe(oldDraft);
  // The real common controller initializes from that exact legacy pair.
  await page.goto(fixtureRoute);
  await ready(page, starter);
  await restore(page, "Undo restore");
  await ready(page, oldDraft);
  expect(await storage(page, legacy)).toBe(oldDraft);
  expect(await storage(page, legacyUndo)).toBeNull();
  expect(await storage(page, unneededCopy)).toBeNull();
  await page.reload();
  await ready(page, oldDraft);
  await fillSource(page, newDraft);
  await expect.poll(() => storage(page, legacy)).toBe(newDraft);
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout:60000});
  await expect(page.locator("#console")).toHaveJSProperty("textContent", "Common controller draft\n");
  await restore(page, "Restore starter");
  await ready(page, starter);
  expect(await storage(page, legacyUndo)).toBe(newDraft);
  // Reopening the existing legacy route still reads edits and undo from common.
  await legacyFixture(page);
  await page.goto(legacyRoute);
  await ready(page, starter);
  await restore(page, "Undo restore");
  await ready(page, newDraft);
  await page.reload();
  await ready(page, newDraft);
  expect(await storage(page, legacyUndo)).toBeNull();
  expect(await storage(page, unneededCopy)).toBeNull();
});

test("an intentionally empty legacy source is preserved and is a valid undo value in common", async ({page}) => {
  await legacyFixture(page);
  await page.goto(legacyRoute);
  await ready(page, starter);
  await fillSource(page, "");
  await expect.poll(() => storage(page, legacy)).toBe("");
  await page.goto(fixtureRoute);
  await ready(page, "");
  await restore(page, "Restore starter");
  await ready(page, starter);
  expect(await storage(page, legacyUndo)).toBe("");
  await page.reload();
  await ready(page, starter);
  await restore(page, "Undo restore");
  await ready(page, "");
  expect(await storage(page, legacy)).toBe("");
  expect(await storage(page, legacyUndo)).toBeNull();
  await legacyFixture(page);
  await page.goto(legacyRoute);
  await ready(page, "");
  expect(await storage(page, unneededCopy)).toBeNull();
});
