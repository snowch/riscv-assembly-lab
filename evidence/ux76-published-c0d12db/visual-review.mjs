// Review the full first viewport as well as the reference matrix's workbench crops.
import { chromium } from "playwright";
import { expect } from "@playwright/test";
import { setTheme } from "../../tests/browser/theme-control.js";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const base = process.env.REFERENCE_BASE;
const release = process.env.REFERENCE_RELEASE;
const out = resolve(process.env.REFERENCE_EVIDENCE);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium" });
const rows = [];
try {
  for (const [width, height] of [[360, 800], [768, 1024], [1024, 900], [1440, 1000]]) {
    for (const theme of ["light", "dark"]) {
      const context = await browser.newContext({ viewport: { width, height } });
      try {
        const page = await context.newPage();
        await page.goto(base + "lessons/read-bits/");
        await expect(page.locator('meta[name="gpu-release"]')).toHaveAttribute("content", release);
        await expect(page.locator("#source")).toHaveValue(/_start:/);
        await setTheme(page, theme);
        await page.evaluate(() => scrollTo(0, 0));
        await page.waitForFunction(() => scrollY === 0);
        const measures = await page.evaluate(() => {
          const rect = selector => document.querySelector(selector).getBoundingClientRect();
          const scratch = rect("#number-scratch");
          const editor = rect("#source-editor");
          const workspace = rect(".workbench");
          return {
            viewportWidth: innerWidth, viewportHeight: innerHeight,
            scratchWidth: scratch.width, scratchTop: scratch.top,
            scratchHeight: scratch.height, workspaceWidth: workspace.width,
            editorTop: editor.top, editorHeight: editor.height,
            headerHeight: document.querySelector("header").getBoundingClientRect().height,
            firstViewportEditorPixels: Math.max(0, Math.min(editor.bottom, innerHeight) - Math.max(editor.top, 0)),
          };
        });
        rows.push({ theme, ...measures });
        await page.screenshot({ path: resolve(out, `read-bits-${width}-${theme}-top.png`) });
      } finally { await context.close(); }
    }
  }
} finally { await browser.close(); }
await writeFile(resolve(out, "composition.json"), JSON.stringify(rows, null, 2) + "\n");
console.log(JSON.stringify(rows, null, 2));
