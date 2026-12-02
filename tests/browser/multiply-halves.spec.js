// Copyright © 2026 Christopher Snow
import {startChapterActivity,chooseChapterBreakpoint} from "./chapter2-actions.js";
import { expect, test } from "@playwright/test";
import { fillSource, openTools } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const el = (page, id) => page.locator("#" + id);
const half = (page, op) => page.locator(`[data-product-half="${op}"]`);
const result = (page, reg) => page.locator(`[data-result-register="${reg}"] [data-read="hex"]`);
const productLink = page => el(page, "chapter-live-step").getByRole("link", {name: "View product halves"});
const hex = value => "0x" + BigInt.asUintN(64, BigInt(value)).toString(16).padStart(16, "0");
const pause = {timeout: 45000};
const inputs = (source, a, b) => source.replace(/li t0,[^\n]+/, "li t0," + a).replace(/li t1,[^\n]+/, "li t1," + b);

async function start(page) {
  await startChapterActivity(page);
  await expect(el(page, "state-badge")).toHaveText("Paused", pause);
}
async function step(page) {
  await el(page, "step").press("Enter");
  await expect(el(page, "state-badge")).toHaveText("Paused", pause);
  await expect(el(page, "step")).toBeFocused();
}
async function finish(page) {
  await el(page, "continue").press("Enter");
  await expect(el(page, "state-badge")).toHaveText("Finished", pause);
  await expect(el(page, "multiply-evidence")).toBeHidden();
}
async function capture(page, info, stage) {
  if (info.project.name !== "desktop") return;
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({width, height: 1000});
    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);
      const geometry = await page.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect();
        const toolbar = box(".build-toolbar");
        const live = box("#chapter-live-step");
        const result = box("#arithmetic-result-heading");
        const product = box("#multiply-evidence-heading");
        const summary = box("#chapter-live-step");
        const values = [...document.querySelectorAll("[data-product-half], .multiply-cases td code")];
        const unreadable = values.filter(value => {
          const rects = value.getClientRects();
          if (!rects.length) return false;
          const cell = value.parentElement.getBoundingClientRect();
          const bounds = value.getBoundingClientRect();
          return rects.length !== 1 || bounds.right > cell.right;
        }).map(value => value.textContent);
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          unreadable,
          liveGap: live.height ? live.top - toolbar.bottom : null,
          detailGap: summary.height && product.height ? product.top - summary.bottom : null,
          productFirst: !result.height || product.bottom < result.top,
        };
      });
      console.log(`multiply ${stage} ${width} ${theme} ${JSON.stringify(geometry)}`);
      expect(geometry.overflow).toBe(false);
      expect(geometry.unreadable).toEqual([]);
      expect(geometry.productFirst).toBe(true);
      if (width <= 768) {
        expect(geometry.liveGap).not.toBeNull();
        expect(geometry.liveGap).toBeGreaterThanOrEqual(0);
        expect(geometry.liveGap).toBeLessThanOrEqual(16);
        if (stage === "result" || stage === "high-bit") {
          expect(geometry.detailGap).not.toBeNull();
          expect(geometry.detailGap).toBeGreaterThanOrEqual(0);
          expect(geometry.detailGap).toBeLessThan(180);
        }
      }
      await page.screenshot({path: `.artifacts/chapter2-multiply-${stage}-${width}-${theme}.png`, fullPage: true});
    }
  }
}
const ops = ["mul", "mulh", "mulhu", "mulhsu", "mulw"];
async function seeHalves(page, op, value) {
  await expect(half(page, op)).toHaveText(op === "mul" ? Array(3).fill(value) : value);
}

test("2.12 shows actual high and low halves incrementally, including a high-bit operand", async ({page}, info) => {
  test.setTimeout(180000);
  await page.goto("/lessons/multiply-halves/");
  const starter = await el(page, "source").inputValue();
  await expect(el(page, "focus-source")).toHaveAttribute("aria-pressed", "false");
  await expect(el(page, "chapter-start-breakpoint")).toBeChecked();
  await start(page);
  await expect(el(page, "multiply-evidence")).toBeVisible();
  await expect(el(page, "multiply-evidence")).toContainText("its old value is the register’s incoming state");
  await expect(el(page, "multiply-evidence").getByRole("listitem")).toHaveCount(3);
  await expect(el(page, "arithmetic-step-rows")).toContainText("Not yet executed");
  for (const op of ops) await seeHalves(page, op, "—");
  await capture(page, info, "before");
  const expected = [-6n, -1n, 2n, -1n, -6n];
  for (const [index, op] of ops.entries()) {
    await step(page);
    await seeHalves(page, op, hex(expected[index]));
    for (const pending of ops.slice(index + 1)) await seeHalves(page, pending, "—");
    if (op === "mul") await capture(page, info, "low");
    if (op === "mulh") await capture(page, info, "before-unsigned-high");
    if (op === "mulhu") await capture(page, info, "unsigned-high");
  }
  for (const [i, value] of expected.entries()) await expect(result(page, "t" + (i + 2))).toHaveText(hex(value));
  await capture(page, info, "result");
  if (info.project.name === "phone") {
    await expect(el(page, "chapter-live-step").locator('[data-live-step="inputs"]')).toHaveText(
      `Actual inputs: t0 = ${hex(-2n)} · t1 = ${hex(3n)}`,
    );
    await expect(el(page, "chapter-live-step").locator('[data-live-step="destination"]')).toContainText(hex(-6n));
    await productLink(page).press("Enter");
    await expect(el(page, "multiply-evidence")).toBeFocused();
    await expect(el(page, "multiply-evidence-heading")).toBeInViewport();
  }
  await finish(page);

  await fillSource(page, inputs(starter, "-2", "0x8000000000000000"));
  await start(page);
  for (const op of ops) await seeHalves(page, op, "—");
  for (const [i, value] of [0n, 1n, 0x7fffffffffffffffn, -1n, 0n].entries()) {
    await step(page);
    await seeHalves(page, ops[i], hex(value));
  }
  await capture(page, info, "high-bit");
  await finish(page);

  await start(page);
  await step(page);
  await fillSource(page, starter);
  await expect(el(page, "state-badge")).toHaveText("Stopped", pause);
  await expect(el(page, "multiply-evidence")).toBeHidden();
  for (const op of ops) await seeHalves(page, op, "—");
  await expect(productLink(page)).toBeHidden();
  await chooseChapterBreakpoint(page,"chapter-breakpoint");
  await start(page);
  await expect(result(page, "t4")).toHaveText(hex(2n));
  await expect(el(page, "multiply-evidence")).toBeHidden();
  await finish(page);
});

test("2.12 Continue to the result does not fill unstepped halves, and Stop clears captures", async ({page}) => {
  await page.goto("/lessons/multiply-halves/");
  const source = await el(page, "source").inputValue();
  const resultLine = source.split("\n").findIndex(line => line.trim() === "inspect_result:") + 2;
  await openTools(page, "debugger");
  await page.getByRole("button", {name: `Set breakpoint at source line ${resultLine}`}).click();
  await start(page);
  await step(page);
  await seeHalves(page, "mul", hex(-6n));
  await el(page, "continue").press("Enter");
  await expect(result(page, "t4")).toHaveText(hex(2n), pause);
  await seeHalves(page, "mul", hex(-6n));
  for (const op of ops.slice(1)) await seeHalves(page, op, "—");
  await el(page, "stop").press("Enter");
  await expect(el(page, "state-badge")).toHaveText("Stopped", pause);
  await expect(el(page, "multiply-evidence")).toBeHidden();
  await expect(productLink(page)).toBeHidden();
  for (const op of ops) await seeHalves(page, op, "—");
});

test("2.12 planted high and word instructions fail distinct real inputs and can be repaired", async ({page}) => {
  test.setTimeout(120000);
  await page.goto("/lessons/multiply-halves/");
  const starter = await el(page, "source").inputValue();
  await page.locator('[data-chapter-draft="exercise"]').first().press("Enter");
  const wrong = await el(page, "source").inputValue();
  await expect(el(page, "source")).toHaveValue(starter.replace("mulhu t4", "mulh t4").replace("mulw t6", "mul t6"));
  await fillSource(page, inputs(wrong, "-1", "2"));
  await start(page);
  for (const op of ops) await step(page);
  await expect(result(page, "t4")).toHaveText(hex(-1n));
  await expect(result(page, "t6")).toHaveText(hex(-2n));
  await seeHalves(page, "mulhu", "—");
  await seeHalves(page, "mulw", "—");
  await finish(page);

  await chooseChapterBreakpoint(page,"chapter-breakpoint");
  await fillSource(page, inputs(wrong, "0x100000001", "3"));
  await start(page);
  await expect(result(page, "t6")).toHaveText(hex(0x300000003n));
  await finish(page);
  const repair = wrong.replace("mulh t4", "mulhu t4").replace("mul t6", "mulw t6");
  for (const [a, b, high, word] of [["-1", "2", 1n, -2n], ["0x100000001", "3", 0n, 3n]]) {
    await fillSource(page, inputs(repair, a, b));
    await start(page);
    await expect(result(page, "t4")).toHaveText(hex(high));
    await expect(result(page, "t6")).toHaveText(hex(word));
    await finish(page);
  }
  await page.locator('[data-chapter-draft="explore"]').first().press("Enter");
  await expect(el(page, "source")).toHaveValue(starter);
});
