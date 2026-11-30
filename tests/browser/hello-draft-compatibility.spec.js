// Copyright © 2026 Christopher Snow
// Technical fixture only: exercise the real common draft controller with the
// unchanged Hello program before switching the learner-facing Hello route.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "./editor-helpers.js";

const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const oldDraft = starter.replace("Hello, RISC-V!", "Legacy draft") + "\n# preserved note\n";
const newDraft = starter.replace("Hello, RISC-V!", "Common controller draft") + "\n# new note\n";
const legacy = "riscv-assembly-lab:hello-source:v1";
const legacyUndo = legacy + ":undo-restore";
const unneededCopy = "riscv-assembly-lab:hello-world:explore:v2";
const fixtureRoute = "/lessons/system-calls/";

async function commonControllerFixture(page) {
  // Only the test's lesson data changes. Real common controller, editor,
  // assembler, linker, worker and storage remain the production paths.
  await page.route("**/lessons/system-calls/", async route => {
    const response = await route.fetch();
    const html = await response.text();
    const data = /(<script type="application\/json" id="lesson-data">)([\s\S]*?)(<\/script>)/;
    expect(data.test(html)).toBe(true);
    const body = html.replace(data, (_, before, raw, after) => {
      const lesson = JSON.parse(raw);
      Object.assign(lesson, { id: "hello-world", kind: "program", starter, sourceName: "hello.s" });
      return before + JSON.stringify(lesson).replaceAll("<", "\\u003c") + after;
    });
    await route.fulfill({ response, body });
  });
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
  await page.goto("/lessons/hello-world/");
  await ready(page, starter);
  await fillSource(page, oldDraft);
  await restore(page, "Restore starter");
  await ready(page, starter);
  expect(await storage(page, legacy)).toBe(starter);
  expect(await storage(page, legacyUndo)).toBe(oldDraft);
  // The real common controller initializes from that exact legacy pair.
  await commonControllerFixture(page);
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
  await page.goto("/lessons/hello-world/");
  await ready(page, starter);
  await restore(page, "Undo restore");
  await ready(page, newDraft);
  await page.reload();
  await ready(page, newDraft);
  expect(await storage(page, legacyUndo)).toBeNull();
  expect(await storage(page, unneededCopy)).toBeNull();
});

test("an intentionally empty legacy source is preserved and is a valid undo value in common", async ({page}) => {
  await page.goto("/lessons/hello-world/");
  await ready(page, starter);
  await fillSource(page, "");
  await expect.poll(() => storage(page, legacy)).toBe("");
  await commonControllerFixture(page);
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
  await page.goto("/lessons/hello-world/");
  await ready(page, "");
  expect(await storage(page, unneededCopy)).toBeNull();
});
