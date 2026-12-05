// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { openTools } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const starter = await readFile(new URL("../../content/opening/focus-on-instructions.s", import.meta.url), "utf8");
const route = "/lessons/focus-on-instructions/";
const field = (page, name) => page.locator(`[data-instruction-register="${name}"]`);
const markers = page => page.locator(".source-fold-placeholder");

async function start(page) {
  await page.locator("#step").click();
  await expect(page.locator("#step")).toHaveText("Step instruction", { timeout: 45000 });
}
async function step(page, name, value) {
  await page.locator("#step").click();
  await expect(field(page, name)).toHaveText(String(value));
}
async function download(page, id) {
  const pending = page.waitForEvent("download");
  await page.locator(id).click();
  return readFile(await (await pending).path());
}
async function finish(page) {
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#instruction-output")).toContainText("No console output");
}
async function changeLine(page, line, replacement) {
  const editor = page.locator(".cm-content");
  await editor.press("Control+Home");
  for (let i = 1; i < line; i++) await editor.press("ArrowDown");
  await editor.press("End");
  const prior = (await page.locator("#source").inputValue()).split("\n")[line - 1];
  for (let i = 0; i < prior.length; i++) await editor.press("Shift+ArrowLeft");
  await page.keyboard.insertText(replacement);
}

async function fold(page,id) {
  await openTools(page,"setup");
  await page.locator(id).press("Space");
  await page.getByRole("button",{name:"Tools",exact:true}).click();
}
async function capture(page, moment) {
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);
      await openTools(page,"setup");
      await page.locator("#source-folding").scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await page.locator("#source-folding").evaluate(section => {
        const box = section.getBoundingClientRect();
        return [...section.querySelectorAll("button")].every(button => {
          const b = button.getBoundingClientRect();
          return b.left >= box.left && b.right <= box.right;
        });
      })).toBe(true);
      expect(await markers(page).evaluateAll(placeholders => placeholders.every(marker => {
        const available = marker.closest(".cm-scroller").getBoundingClientRect();
        return marker.getBoundingClientRect().right <= available.right
          && marker.scrollWidth <= marker.clientWidth;
      }))).toBe(true);
      const active=page.locator(".cm-execution-line");
      if(await active.count()){
        await active.scrollIntoViewIfNeeded();
        await expect.poll(()=>page.evaluate(()=>{
          const line=document.querySelector(".cm-execution-line");
          const number=document.querySelector("#step-location").textContent.match(/source line (\d+)/)?.[1];
          const gutter=document.querySelector(`[data-breakpoint-line="${number}"]`);
          if(!line||!gutter)return false;
          const a=line.getBoundingClientRect(),b=gutter.getBoundingClientRect();
          return Math.abs((a.top+a.bottom)-(b.top+b.bottom))<4;
        })).toBe(true);
      }
      await page.screenshot({ path: `.artifacts/source-folding-${moment}-${width}-${theme}.png`, fullPage: true });
      await page.getByRole("button",{name:"Tools",exact:true}).click();
    }
  }
}

test("fresh learner steps real instructions with advanced tools closed", async ({ page }) => {
  await page.goto(route);
  const instructions=page.locator(".reference-followup");
  await expect(instructions).toContainText("Choose Start stepping to pause before the first machine instruction.");
  await expect(instructions).toContainText("Choose Step instruction for each real instruction");
  await expect(instructions).toContainText("4096, then 4097");
  await expect(instructions).toContainText("inspect_result, the first exit instruction");
  await expect(instructions).toContainText("The program does not print it");
  const dock=page.locator("#workspace-tools-dock");
  await expect(dock).toBeHidden();
  await expect(page.locator('[data-breakpoint-line][aria-pressed="true"]')).toHaveCount(0);
  await start(page);
  await expect(page.locator(".cm-execution-line")).toContainText("li t0, 4097");
  await expect(dock).toBeHidden();
  await step(page,"t0",4096);
  await step(page,"t0",4097);
  await step(page,"t1",5);
  await step(page,"t2",4102);
  await expect(page.locator("#instruction-observation")).toContainText("Paused at inspect_result");
  await expect(page.locator(".cm-execution-line")).toContainText("addi a0, x0, 0");
  await expect(dock).toBeHidden();
  await finish(page);
  await expect(dock).toBeHidden();
  await openTools(page, "debugger");
  await expect(page.locator("#debugger-panel")).toBeVisible();
  await page.getByRole("button",{name:"Tools",exact:true}).click();
  await expect(dock).toBeHidden();
  await changeLine(page,5,"    bogus_opcode t0, 4097");
  await page.locator("#step").click();
  await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:45000});
  await expect(dock).toBeVisible();
  await expect(page.locator("#diagnostic-lines")).toContainText("bogus_opcode");
});

test("folding keeps the complete source, ELF, breakpoints and actual paused checkpoint", async ({ page }, info) => {
  test.setTimeout(150000);
  await page.goto("/lessons/add-inside-processor/");
  await page.getByRole("link", { name: /Focus on instructions without hiding the program/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1.6 — Focus on instructions without hiding the program");
  const source = page.locator("#source");
  await expect(source).toHaveValue(starter);
  expect(await page.locator("#complete-source").textContent()).toBe(starter);
  await expect(markers(page)).toHaveCount(0);
  await expect(page.locator("#fold-entry")).toContainText("4 lines");
  await expect(page.locator("#fold-exit")).toContainText("3 lines");
  // Set breakpoints in the calculation and in the region that will be folded.
  const breakpoint = page.locator('[data-breakpoint-line="7"]');
  const exitBreakpoint = page.locator('[data-breakpoint-line="10"]');
  await breakpoint.click();
  await exitBreakpoint.click();
  await expect(breakpoint).toHaveAttribute("aria-pressed", "true");
  const draft = () => page.evaluate(() => localStorage.getItem("riscv-assembly-lab:focus-on-instructions:explore:v2"));
  const originalDraft = await draft();
  await page.locator("#focus-source").press("Enter");
  await expect(markers(page)).toHaveText(["Entry and setup · 4 lines folded", "Exit · 3 lines folded"]);
  await expect(page.locator(".cm-content")).toContainText("inspect_result:");
  await expect(source).toHaveValue(starter);
  await expect(breakpoint).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
  if (info.project.name === "desktop") await capture(page, "folded");

  await start(page);
  const entry = await field(page,"pc").textContent();
  const elf = await download(page,"#download-elf");
  expect(elf.readBigUInt64LE(24)).toBe(BigInt(entry));
  await expect(page.locator('.instruction-source-group[data-source-line="5"] .instruction-bytes')).toHaveText(["b7 12 00 00","9b 82 12 00"]);
  await fold(page,"#fold-entry");
  await expect(page.locator("#fold-entry")).toHaveAttribute("aria-expanded","true");
  await expect(field(page,"pc")).toHaveText(entry);
  expect(await download(page,"#download-elf")).toEqual(elf);
  await fold(page,"#fold-entry");
  const exportedSource = await download(page,"#download");
  expect(exportedSource).toEqual(Buffer.from(starter));
  await expect(source).toHaveValue(starter);
  expect(await draft()).toBe(originalDraft);
  await step(page,"t0",4096);
  await step(page,"t0",4097);
  await step(page,"t1",5);
  await step(page,"t2",4102);
  const resultPC = await page.locator("#instruction-checkpoint").textContent();
  await expect(field(page,"pc")).toHaveText(resultPC);
  await expect(page.locator("#instruction-observation")).toContainText("Paused at inspect_result");
  await expect(page.locator("#source-fold-status")).toContainText("Exit expanded");
  await expect(page.locator("#fold-exit")).toHaveAttribute("aria-disabled","true");
  await expect(page.locator(".cm-execution-line")).toContainText("addi a0, x0, 0");
  await expect(breakpoint).toHaveAttribute("aria-pressed","true");
  await expect(exitBreakpoint).toHaveAttribute("aria-pressed","true");
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
  if (info.project.name === "desktop") await capture(page, "checkpoint");
  await page.locator("#continue").click();
  await expect(page.locator(".cm-execution-line")).toContainText("addi a7, x0, 2");
  await finish(page);

  await page.locator("#focus-source").press("Enter");
  await expect(markers(page)).toHaveCount(0);
  await expect(source).toHaveValue(starter);
  await start(page);
  expect(await download(page,"#download-elf")).toEqual(elf);
  await page.locator("#stop").click();
  await expect(page.locator("#step")).toHaveText("Start stepping");
  await changeLine(page,5,"    li t0, 31");
  const short = starter.replace("li t0, 4097","li t0, 31");
  await expect(source).toHaveValue(short);
  await expect(page.locator("#instruction-observation")).toContainText("Source changed");
  await expect(page.locator("#download-elf")).toBeDisabled();
  await start(page);
  await expect(page.locator('.instruction-source-group[data-source-line="5"] .instruction-row')).toHaveCount(1);
  await step(page,"t0",31);
  await step(page,"t1",5);
  await step(page,"t2",36);
  await finish(page);
  const shortElf = await download(page,"#download-elf");
  await fold(page,"#fold-exit");
  await expect(markers(page)).toHaveText(["Exit · 3 lines folded"]);
  await fold(page,"#fold-exit");
  await changeLine(page,9,"    addi a0, x0, 7");
  await expect(source).toHaveValue(short.replace("addi a0, x0, 0","addi a0, x0, 7"));
  await expect(page.locator("#instruction-observation")).toContainText("Source changed");
  await start(page);
  expect(await download(page,"#download-elf")).not.toEqual(shortElf);
  await finish(page);
  await page.locator(".cm-content").press("Control+z");
  await expect(source).toHaveValue(short);
  await page.reload();
  await expect(source).toHaveValue(short);
  await expect(markers(page)).toHaveCount(0);
  await page.locator("#restore").click();
  await expect(source).toHaveValue(starter);
  await page.locator("#restore").click();
  await expect(source).toHaveValue(short);

  await page.goto("/playground/");
  await openTools(page, "projects");
  const actions = page.locator(".project-actions");
  if (!(await actions.evaluate(element => element.open))) {
    await actions.locator(":scope > summary").click();
  }
  const chooser = page.waitForEvent("filechooser");
  await page.locator("#import-file").click();
  await (await chooser).setFiles({
    name: "lesson.s",
    mimeType: "text/plain",
    buffer: exportedSource,
  });
  await expect(page.locator("#import-project-kind")).toHaveValue("program");
  await page.locator("#import-project-form button[type=submit]").click();
  await expect(source).toHaveValue(starter);
  await expect(page.locator("#source-folding")).toHaveCount(0);
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout:45000});
  await page.reload();
  await expect(source).toHaveValue(starter);
});

test("view changes during runner preparation and execution preserve the genuine run", async ({ page }, info) => {
  await page.addInitScript(() => { window.SharedWorker = undefined; });
  const request = Promise.withResolvers(), release = Promise.withResolvers();
  await page.route("**/as-new.wasm", async route => {
    request.resolve();
    await release.promise;
    await route.continue().catch(() => {});
  });
  await page.goto(route);
  await page.locator("#step").click();
  try {
    await request.promise;
    if (info.project.name === "phone") await page.locator("#focus-source").tap();
    else await page.locator("#focus-source").press("Enter");
    await expect(markers(page)).toHaveCount(2);
    await fold(page,"#fold-exit");
    await expect(markers(page)).toHaveCount(1);
    await expect(page.locator("#source")).toHaveValue(starter);
  } finally { release.resolve(); }
  await expect(page.locator("#step")).toHaveText("Step instruction", { timeout: 45000 });
  await step(page,"t0",4096);
  await step(page,"t0",4097);
  await step(page,"t1",5);
  await step(page,"t2",4102);
  // Both actions run in one browser task while the worker continues.
  const foldedDuringRun = await page.evaluate(() => {
    document.querySelector("#continue").click();
    const running = document.querySelector("#run").disabled;
    document.querySelector("#fold-exit").click();
    return running && document.querySelector("#fold-exit").getAttribute("aria-expanded") === "false";
  });
  expect(foldedDuringRun).toBe(true);
  await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout:45000});
  await expect(page.locator("#instruction-output")).toContainText("No console output");
  await expect(page.locator("#source")).toHaveValue(starter);
});

test("offline release opens the unvisited lesson and steps the complete folded source", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "Offline release flow is exercised once.");
  test.setTimeout(180000);
  const root = path.resolve(".build/site");
  const mime = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".json": "application/json",
    ".css": "text/css",
    ".wasm": "application/wasm",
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
  await context.addInitScript(() => localStorage.setItem("riscv-assembly-lab:runner-intro:1","1"));
  try {
    await page.goto(base + "/");
    await page.locator("#app-status-open").click();
    await page.locator("#download-update").click();
    await expect(page.locator("#version-status")).toContainText("Downloaded and ready", {timeout:120000});
    await context.setOffline(true);
    const offline = await context.newPage();
    await offline.goto(base + route);
    await expect(offline.locator("#source")).toHaveValue(starter);
    await offline.locator("#focus-source").press("Enter");
    await expect(markers(offline)).toHaveCount(2);
    await start(offline);
    await step(offline,"t0",4096);
    await step(offline,"t0",4097);
    await step(offline,"t1",5);
    await step(offline,"t2",4102);
    await expect(offline.locator("#instruction-observation")).toContainText("Paused at inspect_result");
    expect(await download(offline,"#download")).toEqual(Buffer.from(starter));
    await finish(offline);
    await offline.close();
  } finally {
    await context.setOffline(false);
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
