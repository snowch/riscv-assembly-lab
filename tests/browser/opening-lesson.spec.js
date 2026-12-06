// Copyright © 2026 Christopher Snow
import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const messageSource = (message) => starter.replace("Hello, RISC-V!", message);

test.use({ storageState: { cookies: [], origins: [] } });

test("the course starts with a complete xv6 program and checks actual finished output", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  await page.getByRole("link", { name: "Start the course" }).press("Enter");
  await expect(page).toHaveURL(/\/lessons\/hello-world\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "1.1 — Run your first RISC-V program",
  );
  await expect(page.locator(".intro p strong").first()).toHaveText("Your goal:");
  await expect(page.getByRole("heading", { name: "Before moving on" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Download for Pico 2" })).toBeVisible();
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(page.locator("#run")).toBeEnabled();
  const editor = page.getByRole("textbox", { name: "Assembly source: hello.s" });
  await expect(editor).toHaveAttribute("tabindex", "0");
  await editor.focus();
  await editor.press("Escape");
  await editor.press("Tab");
  await expect(page.getByRole("button", { name: "Build & Run", exact: true })).toBeFocused();
  for (let i = 0; i < 15 && !(await page.getByRole("button", { name: "Restore starter" }).evaluate(el => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(page.getByRole("button", { name: "Restore starter" })).toBeFocused();

  const run = page.getByRole("button", { name: "Build & Run", exact: true });
  const output = page.getByLabel("Program output", { exact: true });
  const status = page.locator("#opening-check-status");

  async function runAndRead(message) {
    await run.press("Enter");
    await expect(page.locator("#runner-intro")).toBeHidden();
    await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
    await expect(output).toHaveJSProperty("textContent", message + "\n");
  }

  await runAndRead("Hello, RISC-V!");
  await expect(status).toBeEmpty();
  await fillSource(page, messageSource("Hello, assembly!"));
  await expect(page.locator("#snapshot-note")).toBeVisible();
  await runAndRead("Hello, assembly!");
  await expect(status).toBeEmpty();

  // Including the target text in source is insufficient for completion.
  await fillSource(page, messageSource("Hi!") + "\n# Assembly works!\n");
  await runAndRead("Hi!");
  await expect(status).toBeEmpty();

  const correct = messageSource("Assembly works!");
  await fillSource(page, correct);
  // Load the saved valid draft as the baseline. Two rapid whole-document
  // replacements can share one CodeMirror history event.
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(correct);
  await fillSource(page, correct.replace('"Assembly works!\\n"', "Hello"));
  await run.press("Enter");
  await expect(page.locator("#state-badge")).toHaveText("Error", { timeout: 45000 });
  await expect(page.locator("#diagnostic-lines")).toContainText("hello.s:4: Error");
  await expect(output).toBeEmpty();
  await expect(status).toBeEmpty();
  await page.screenshot({path:`.artifacts/opening-error-${test.info().project.name}.png`,fullPage:true});
  await page.locator(".cm-content").press("Control+z");
  await expect(page.locator("#source")).toHaveValue(correct);
  await runAndRead("Assembly works!");
  await expect(status).toHaveText("Practical check complete for this run · saved in this browser");

  await page.reload();
  await expect(page.locator("#source")).toHaveValue(correct);
  await expect(status).toHaveText("Previously completed · saved in this browser");
  await page.goto("/");
  await page.locator("#course-contents > summary").click();
  await page.locator("#chapter-1 > summary").click();
  await expect(page.locator('[data-completion="hello-world"]')).toBeVisible();
});

test("opening target comparison keeps both paths readable at review widths", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "This test sets all review viewport widths.");
  await page.goto("/lessons/hello-world/");
  await expect(page.locator("#run")).toBeEnabled();
  await fillSource(page, messageSource("Assembly works!"));
  await page.locator("#run").click();
  await expect(page.locator(".run-panel #opening-check-status")).toContainText(
    "Practical check complete",
    { timeout: 45000 },
  );
  await expect(page.locator("#console")).toHaveJSProperty("textContent", "Assembly works!\n");
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);
      const geometry = await page.locator(".execution-path").evaluate((figure) => {
        const table=figure.querySelector("table");
        const box=table.getBoundingClientRect();
        return {
          fitsPage: document.documentElement.scrollWidth <= innerWidth,
          fitsCells: [...table.querySelectorAll("td,th")].every(cell=>{
            const r=cell.getBoundingClientRect();return r.left>=box.left-1&&r.right<=box.right+1&&cell.scrollWidth<=cell.clientWidth+1;
          }),
          rows: table.tBodies[0].rows.length,
        };
      });
      expect(geometry).toEqual({fitsPage:true,fitsCells:true,rows:2});
      await page.screenshot({
        path: `.artifacts/opening-${width}-${theme}.png`,
        fullPage: true,
      });
    }
  }
});

async function pausePreparation(page) {
  // Use the built-in dedicated-worker fallback so Playwright can hold a real
  // tool download. Run, compile, link and xv6 remain the production paths.
  await page.addInitScript(() => { window.SharedWorker = undefined; });
  const requested = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route("**/as-new.wasm", async (route) => {
    requested.resolve();
    await release.promise;
    // The real request may already be cancelled by the Stop test.
    await route.continue().catch(() => {});
  });
  return { requested: requested.promise, release: release.resolve };
}

test("edits during preparation keep the submitted output stale and the draft intact", async ({ page }) => {
  const gate = await pausePreparation(page);
  await page.goto("/lessons/hello-world/");
  const submitted = messageSource("Assembly works!");
  const newer = messageSource("Hello, assembly!");
  await fillSource(page, submitted);
  await page.locator("#run").click();
  try {
    await gate.requested;
    await expect(page.locator("#run-status")).toHaveText("Preparing to build and run…");
    await fillSource(page, newer);
  } finally {
    gate.release();
  }
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#console")).toHaveJSProperty("textContent", "Assembly works!\n");
  await expect(page.locator("#snapshot-note")).toBeVisible();
  await expect(page.locator("#opening-check-status")).toBeEmpty();

  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#console")).toHaveJSProperty("textContent", "Hello, assembly!\n");
  await expect(page.locator("#snapshot-note")).toBeHidden();
  await expect(page.locator("#opening-check-status")).toBeEmpty();

  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(starter);
  await page.reload();
  await page.getByRole("button", { name: "Undo restore" }).click();
  await expect(page.locator("#source")).toHaveValue(newer);
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(newer);
});

test("stopping while a tool downloads prevents late output and permits a fresh run", async ({ page }) => {
  const gate = await pausePreparation(page);
  const executions = [];
  page.on("worker", (worker) => {
    if (new URL(worker.url()).pathname.endsWith("/worker.js")) executions.push(worker);
  });
  await page.goto("/lessons/hello-world/");
  const submitted = messageSource("Assembly works!");
  await fillSource(page, submitted);
  await page.locator("#run").click();
  try {
    await gate.requested;
    await expect(page.locator("#run-status")).toHaveText("Preparing to build and run…");
    await page.locator("#stop").click();
    await expect(page.locator("#runner-summary")).toHaveText("Stopped");
  } finally {
    gate.release();
  }
  await expect(page.locator("#state-badge")).toHaveText("Stopped");
  await expect(page.locator("#console")).not.toContainText("Assembly works!");
  await expect(page.locator("#opening-check-status")).toBeEmpty();
  await expect(page.locator("#source")).toHaveValue(submitted);

  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#console")).toHaveJSProperty("textContent", "Assembly works!\n");
  await expect(page.locator("#opening-check-status")).toContainText("Practical check complete");
  expect(executions).toHaveLength(1);
});

test("opening resource rows and optional hardware purpose stay consistent", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "This test sets all review viewport widths.");
  for (const [route, count] of [["hello-world", 3], ["meet-the-machine", 5], ["source-to-machine", 5]]) {
    await page.goto("/lessons/" + route + "/");
    const resources = page.locator(".lesson-resources");
    if (route === "hello-world")
      await expect(page.locator(".run-actions").getByRole("button", {name: "Download for Pico 2"})).toBeEnabled();
    else
      await expect(resources.getByRole("button", {name: "Open current code in Playground"})).toBeEnabled();
    const rows = resources.locator(":scope > details:visible");
    await expect(rows).toHaveCount(count);
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const theme of ["light", "dark"]) {
        await setTheme(page, theme);
        expect(await rows.evaluateAll(elements => elements.every(row => {
          const summary = row.querySelector(":scope > summary");
          return row.classList.contains("resource-row") &&
            getComputedStyle(summary).display === "flex" &&
            summary.querySelector("svg.ui-icon") &&
            summary.querySelector(".resource-label") &&
            summary.querySelector(".resource-chevron");
        }))).toBe(true);
        expect(await resources.evaluate(el => {
          const nav = document.querySelector(".lesson-navigation");
          return Boolean(el.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING) &&
            document.documentElement.scrollWidth <= innerWidth;
        })).toBe(true);
        const detail = route === "hello-world" ? resources.locator("#hello-browser-help") : resources.locator(".opening-extra");
        await detail.locator("summary").click();
        await expect(detail.locator(".explanation-body")).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await detail.locator("summary").click();
      }
    }
  }
});
