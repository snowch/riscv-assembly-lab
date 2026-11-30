// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const reference = await readFile(new URL("../../content/opening/write-your-own-program-reference.s", import.meta.url), "utf8");
const broken = reference.replace("add t2, t2, t3", "add t2, t0, t3");
const route = "/lessons/write-your-own-program/";
const field = (page, name) => page.locator(`[data-instruction-register="${name}"]`);
const badge = page => page.locator("#state-badge");

async function pauseAtResult(page, value) {
  const breakpoint = page.getByRole("checkbox", { name: "Pause at inspect_result" });
  if (!(await breakpoint.isChecked())) await breakpoint.press("Space");
  await expect(breakpoint).toBeChecked();
  await page.getByRole("button", { name: "Start debugging", exact: true }).click();
  await expect(page.locator("#instruction-observation")).toContainText("Paused at inspect_result", { timeout: 45000 });
  await expect(field(page, "t2")).toHaveText(String(value));
  const pc = await field(page, "pc").textContent();
  await expect(page.locator("#independent-breakpoint-status")).toContainText(pc);
  await expect(page.locator(".instruction-row[aria-current=step]")).toHaveAttribute("data-address", pc);
  await expect(page.locator(".cm-execution-line")).toContainText("addi a0, x0, 0");
  return pc;
}

async function finish(page) {
  await page.locator("#continue").click();
  await expect(badge(page)).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#instruction-output")).toContainText("No console output");
  for(const name of ["pc","t0","t1","t2","t3"])
    await expect(field(page,name)).toHaveText("—");
  await expect(page.locator("#instruction-observation")).toHaveText("Program finished. Live register fields are cleared after termination. Empty console output does not prove the sum is correct.");
}

async function capture(page, moment) {
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);
      await page.locator("#instruction-state").scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const sourceLine = page.locator(".cm-execution-line");
      await sourceLine.scrollIntoViewIfNeeded();
      await expect.poll(() => sourceLine.evaluate(line => {
        const bounds = line.getBoundingClientRect();
        const editor = line.closest(".cm-scroller").getBoundingClientRect();
        return bounds.top >= editor.top && bounds.bottom <= editor.bottom;
      })).toBe(true);
      const current = page.locator(".instruction-row[aria-current=step]");
      expect(await current.evaluate(row => {
        const {left, right} = row.getBoundingClientRect();
        const container = row.closest("#instruction-listing").getBoundingClientRect();
        return left >= container.left && right <= container.right;
      })).toBe(true);
      await page.screenshot({path: `.artifacts/independent-program-${moment}-${width}-${theme}.png`, fullPage: true});
    }
  }
}

test("blank independent draft and broken sum use separate source, undo and genuine execution", async ({ page }, info) => {
  test.setTimeout(190000);
  await page.goto("/lessons/focus-on-instructions/");
  await page.getByRole("link", { name: /Write and debug your own program/ }).click();
  const editor = page.locator(".cm-content");
  const source = page.locator("#source");
  const openBroken = page.getByRole("button", { name: "Open the broken sum draft" });
  await expect(source).toHaveValue("");
  const instructions=page.getByRole("region",{name:"Try it"});
  await expect(instructions).toContainText("Select Pause at inspect_result, then choose Start debugging.");
  await expect(instructions).toContainText("find the t2 field in Registers and machine instructions");
  await expect(instructions).toContainText("The live fields clear after termination");
  await expect(page.getByRole("heading",{name:"Registers and machine instructions"})).toBeVisible();
  await expect(badge(page)).toHaveText("Ready");
  await expect(openBroken).toBeDisabled();
  await expect(page.getByRole("button", { name: "Start debugging", exact: true })).toHaveCount(1);
  const solution = page.getByText("Show a worked solution", { exact: true });
  await solution.press("Enter");
  await expect(page.getByLabel("Worked assembly solution")).toBeVisible();
  await expect(source).toHaveValue("");
  await solution.press("Enter");

  await fillSource(page, reference);
  const referencePc = await pauseAtResult(page, 21);
  for (const [name, value] of [["t0", "7"], ["t1", "5"], ["t3", "9"]]) {
    await expect(field(page, name)).toHaveText(value);
  }
  if (info.project.name === "desktop") await capture(page, "success");
  await finish(page);
  await page.locator("#lesson-complete").check();

  await openBroken.press("Enter");
  await expect(editor).toBeFocused();
  await expect(source).toHaveValue(broken);
  await page.locator("#step").click();
  await expect(page.locator("#step")).toHaveText("Step instruction", { timeout: 45000 });
  for (let i = 0; i < 4; i++) await page.locator("#step").click();
  await expect(field(page, "t2")).toHaveText("12");
  await expect(page.locator(".cm-execution-line")).toContainText("add t2, t0, t3");
  await page.locator("#step").click();
  await expect(field(page, "t2")).toHaveText("16");
  if (info.project.name === "desktop") await capture(page, "broken");
  await finish(page);
  // Repair the single wrong operand through the visible editor.
  await expect(source).toHaveValue(broken);
  await expect(page.locator("#broken-sum-task")).toContainText("Change only that instruction");
  await editor.press("Control+Home");
  for(let line=1;line<9;line++) await editor.press("ArrowDown");
  await editor.press("End");
  for(let character=0;character<4;character++) await editor.press("ArrowLeft");
  await editor.press("Shift+ArrowLeft");
  await page.keyboard.insertText("2");
  await expect(source).toHaveValue(reference);
  await expect(page.locator("#instruction-observation")).toHaveText("Source changed. Start debugging again to resolve inspect_result.");
  await pauseAtResult(page, 21);
  for (const [name,value] of [["t0","7"],["t1","5"],["t3","9"]])
    await expect(field(page,name)).toHaveText(value);
  if (info.project.name === "desktop") await capture(page, "corrected");
  await finish(page);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download source", exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.s$/);
  expect(await readFile(await file.path(), "utf8")).toBe(reference);
  await page.getByRole("button", { name: "Return to your program" }).press("Enter");
  await expect(source).toHaveValue(reference);
  await expect(page.locator("#lesson-complete")).toBeChecked();
  await expect(field(page, "t2")).toHaveText("—");
  await page.reload();
  await expect(source).toHaveValue(reference);
  await expect(openBroken).toBeEnabled();
  await openBroken.click();
  await expect(source).toHaveValue(reference);
  await page.getByRole("button", { name: "Return to your program" }).click();

  const alternative = reference.replace("addi t0, x0, 7", "li t4, 7\n    mv t0, t4");
  await fillSource(page, alternative);
  await expect(page.locator("#lesson-complete")).not.toBeChecked();
  const alternativePc = await pauseAtResult(page, 21);
  expect(BigInt(alternativePc)).toBe(BigInt(referencePc) + 4n);
  await finish(page);
  await fillSource(page, alternative + "# last edit\n");
  await expect(page.locator("#instruction-observation")).toContainText("Source changed");
  await expect(page.locator("#instruction-listing")).toBeEmpty();
  await openBroken.click();
  await page.getByRole("button", { name: "Return to your program" }).click();
  await editor.press("Control+z");
  await expect(source).toHaveValue(alternative);
  await page.getByRole("button", { name: "Reset draft", exact: true }).click();
  await expect(source).toHaveValue("");
  await page.getByRole("button", { name: "Undo restore", exact: true }).click();
  await expect(source).toHaveValue(alternative);
});

test("build diagnostics stay genuine and Stop preserves source during preparation", async ({ page }) => {
  test.setTimeout(110000);
  await page.addInitScript(() => { window.SharedWorker = undefined; });
  const requested = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route("**/as-new.wasm", async route => {
    requested.resolve();
    await release.promise;
    await route.continue().catch(() => {});
  });
  await page.goto(route);
  await fillSource(page, reference);
  await page.locator("#step").click();
  try {
    await requested.promise;
    await page.locator("#stop").click();
    await expect(badge(page)).toHaveText("Stopped");
    await expect(page.locator("#source")).toHaveValue(reference);
  } finally {
    release.resolve();
  }
  await fillSource(page, reference.replaceAll("_start", "start"));
  await page.locator("#debug").click();
  await expect(badge(page)).toHaveText("Error", {timeout:45000});
  await expect(page.locator("#diagnostic-lines")).toContainText("_start");
  await expect(field(page, "t2")).toHaveText("—");
  await fillSource(page, reference.replace("add t2, t2, t3", "bogus_opcode t2,t2,t3"));
  await page.locator("#debug").click();
  await expect(badge(page)).toHaveText("Error", {timeout:45000});
  await expect(page.locator("#diagnostic-lines")).toContainText("bogus_opcode");
  await page.screenshot({path:`.artifacts/independent-program-error-${test.info().project.name}.png`,fullPage:true});
  await fillSource(page, reference);
  await pauseAtResult(page, 21);
  await finish(page);
});

test("saved release opens a blank editor and builds learner source entirely offline", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "One built-release offline run covers the same portable assets.");
  test.setTimeout(160000);
  const root = path.resolve(".build/site");
  const mime = {
    ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
    ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm",
  };
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://local").pathname;
      const name = url.endsWith("/") ? url + "index.html" : url;
      res.setHeader("Content-Type", mime[path.extname(name)] ?? "application/octet-stream");
      res.end(await readFile(path.join(root, name)));
    } catch {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  await context.addInitScript(() => localStorage.setItem("riscv-assembly-lab:runner-intro:1", "1"));
  try {
    await page.goto(base + "/");
    await page.locator("#app-status-open").click();
    await page.locator("#download-update").click();
    await expect(page.locator("#version-status")).toContainText("Downloaded and ready", {timeout:110000});
    await context.setOffline(true);
    const offline = await context.newPage();
    await offline.goto(base + route);
    await expect(offline.locator("#source")).toHaveValue("");
    await fillSource(offline, reference);
    await pauseAtResult(offline, 21);
    await finish(offline);
    await offline.close();
  } finally {
    await context.setOffline(false);
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
