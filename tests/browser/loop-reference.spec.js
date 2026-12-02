// Copyright © 2026 Christopher Snow
import {startChapterActivity,chooseChapterBreakpoint} from "./chapter2-actions.js";
import { expect, test } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const el = (page, id) => page.locator("#" + id);
const input = (source, n) => source.replace("addi t0, x0, 3", "addi t0, x0, " + n);
const pausing = {timeout: 45000};

async function visit(page, ordinal, counter, accumulator) {
  await expect(el(page, "loop-visit")).toHaveText(`Captured visit ${ordinal} · Latest capture`, pausing);
  await expect(el(page, "loop-counter")).toHaveText(String(counter));
  await expect(el(page, "loop-accumulator")).toHaveText(String(accumulator));
  await expect(el(page, "branch-next-pc")).toHaveText("—");
  await expect(page.locator(".branch-path[data-observed]")).toHaveCount(0);
}
async function finish(page) {
  await expect(el(page, "continue")).toHaveText("Continue");
  await el(page, "continue").press("Enter");
  await expect(el(page, "state-badge")).toHaveText("Finished", pausing);
  await expect(el(page, "loop-history")).toBeHidden();
}
async function capture(page, info, stage) {
  if (info.project.name !== "desktop") return;
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({width, height: 1000});
    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);
      const layout = await page.evaluate(() => {
        const bounds = selector => document.querySelector(selector).getBoundingClientRect();
        const arrows = bounds(".branch-arrows");
        const node = bounds(".branch-node");
        const taken = bounds("#branch-taken");
        const fall = bounds("#branch-fall-through");
        const live = bounds("#chapter-live-step");
        const toolbar = bounds(".build-toolbar");
        const summary = bounds("#branch-result-heading");
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          hexFits: ["#branch-left-hex", "#branch-right-hex"].every(selector =>
            document.querySelector(selector).getClientRects().length === 1),
          clearArrows: !arrows.height || node.bottom <= arrows.top + 1 &&
            arrows.bottom <= taken.top + 1 && arrows.bottom <= fall.top + 1 &&
            taken.right <= fall.left && Math.abs(taken.top - fall.top) < 1,
          liveGap: live.height ? live.top - toolbar.bottom : null,
          resultGap: summary.height ? summary.top - toolbar.bottom : null,
        };
      });
      expect(layout.overflow).toBe(false);
      expect(layout.clearArrows).toBe(true);
      expect(layout.hexFits).toBe(true);
      if (width <= 768 && layout.resultGap === null) {
        expect(layout.liveGap).not.toBeNull();
        expect(layout.liveGap).toBeGreaterThanOrEqual(0);
        expect(layout.liveGap).toBeLessThanOrEqual(180);
      }
      if (layout.resultGap !== null) expect(Math.abs(layout.liveGap)).toBeLessThanOrEqual(16);
      console.log(`loop ${stage} ${width} ${theme} ${JSON.stringify(layout)}`);
      await page.screenshot({path: `.artifacts/chapter2-loop-${stage}-${width}-${theme}.png`, fullPage: true});
    }
  }
}

test("2.11 actual repeated branch steps, counter, accumulator and read-only history", async ({page}, info) => {
  test.setTimeout(180000);
  await page.goto("/lessons/loop-sum/");
  await expect(el(page, "focus-source")).toHaveAttribute("aria-pressed", "false");
  await startChapterActivity(page);
  await visit(page, 1, 1, 0);
  await expect(el(page, "loop-source-line")).toHaveText("Linked source line 9");
  const loopPC = await el(page, "branch-current-pc").textContent();
  const donePC = await el(page, "branch-target").textContent();
  const bodyPC = await el(page, "branch-fall").textContent();
  expect(BigInt(bodyPC)).toBe(BigInt(loopPC) + 4n);
  await capture(page, info, "before");

  for (const [ordinal, counter, sum, path] of [
    [1, 1, 0, "fall-through"], [2, 2, 1, "fall-through"], [3, 3, 3, "fall-through"], [4, 4, 6, "taken"],
  ]) {
    await visit(page, ordinal, counter, sum);
    await el(page, "step").press("Enter");
    const nextPC = path === "taken" ? donePC : bodyPC;
    await expect(el(page, "branch-current-pc")).toHaveText(nextPC, pausing);
    await expect(el(page, "branch-next-pc")).toHaveText(nextPC);
    await expect(el(page, "branch-pc")).toHaveText(loopPC);
    await expect(el(page, "branch-" + path)).toHaveAttribute("data-observed", "");
    await expect(el(page, "step")).toBeFocused();
    if (ordinal === 1) await capture(page, info, "fall-through");
    if (ordinal < 4) {
      await expect(el(page, "continue")).toHaveText("Next iteration");
      await el(page, "continue").press("Enter");
    }
  }

  await expect(el(page, "branch-result-signed")).toHaveText("6");
  await expect(el(page, "branch-result-path")).toContainText("Visit 4 observed");
  await page.locator("#branch-path-detail > summary").press("Enter");
  await capture(page, info, "done");
  for (const [ordinal, counter, sum] of [[3, 3, 3], [2, 2, 1], [1, 1, 0]]) {
    await el(page, "loop-history-previous").press("Enter");
    await expect(el(page, "loop-visit")).toHaveText(`Captured visit ${ordinal} · History`);
    await expect(el(page, "loop-counter")).toHaveText(String(counter));
    await expect(el(page, "loop-accumulator")).toHaveText(String(sum));
    await expect(el(page, "branch-current-pc")).toHaveText(donePC);
    await expect(el(page, "branch-next-pc")).toHaveText(bodyPC);
    await expect(el(page, "branch-result-signed")).toHaveText("6");
  }
  await expect(el(page, "loop-history-previous")).toHaveAttribute("aria-disabled", "true");
  await capture(page, info, "history");
  await el(page, "loop-history-next").press("Enter");
  await expect(el(page, "loop-visit")).toHaveText("Captured visit 2 · History");
  await finish(page);
  await startChapterActivity(page);
  await visit(page, 1, 1, 0);
  await expect(el(page, "loop-history-previous")).toHaveAttribute("aria-disabled", "true");
});

test("same-PC visits remain distinct, and editing, undo and fresh execution clear history", async ({page}) => {
  await page.goto("/lessons/loop-sum/");
  const starter = await el(page, "source").inputValue();
  const self = starter.replace("blt t0, t1, done", "beq x0, x0, loop");
  await fillSource(page, self);
  await startChapterActivity(page);
  await visit(page, 1, 1, 0);
  const pc = await el(page, "branch-current-pc").textContent();
  await el(page, "step").press("Enter");
  await visit(page, 2, 1, 0);
  await el(page, "loop-history-previous").press("Enter");
  await expect(el(page, "branch-next-pc")).toHaveText(pc);
  await expect(el(page, "branch-taken")).toHaveAttribute("data-observed", "");
  await el(page, "continue").press("Enter");
  await visit(page, 3, 1, 0);
  await el(page, "loop-history-previous").press("Enter");
  await expect(el(page, "loop-visit")).toHaveText("Captured visit 2 · History");
  await expect(el(page, "branch-next-pc")).toHaveText("—");
  await expect(el(page, "branch-outcome")).toHaveText("This visit has no observed branch step.");
  await el(page, "restore").click();
  await expect(el(page, "state-badge")).toHaveText("Stopped", pausing);
  await expect(el(page, "loop-history")).toBeHidden();
  await expect(el(page, "branch-next-pc")).toHaveText("—");
  await expect(el(page, "source")).toHaveValue(starter);
  await el(page, "restore").click();
  await expect(el(page, "source")).toHaveValue(self);
  await startChapterActivity(page);
  await visit(page, 1, 1, 0);
});

test("wrong zero-input loop can be stopped and the repaired draft exits across fresh inputs", async ({page}) => {
  test.setTimeout(120000);
  await page.goto("/lessons/loop-sum/");
  const starter = await el(page, "source").inputValue();
  await page.locator('[data-chapter-draft="exercise"]').first().click();
  const wrong = await el(page, "source").inputValue();
  await expect(el(page, "source")).toHaveValue(starter.replace("blt", "bge"));
  await fillSource(page, input(wrong, 0));
  await startChapterActivity(page);
  await visit(page, 1, 1, 0);
  await el(page, "continue").click();
  await visit(page, 2, 2, 1);
  await chooseChapterBreakpoint(page,"chapter-breakpoint");
  await el(page, "continue").click();
  await expect(el(page, "state-badge")).toHaveText("Running", pausing);
  await el(page, "stop").click();
  await expect(el(page, "state-badge")).toHaveText("Stopped", pausing);
  await expect(el(page, "loop-history")).toBeHidden();
  await expect(el(page, "branch-result")).toBeHidden();
  await expect(el(page, "branch-status")).toContainText("Execution stopped");

  const fixed = wrong.replace("bge", "blt");
  await fillSource(page, input(fixed, 0));
  await chooseChapterBreakpoint(page,"chapter-start-breakpoint");
  await startChapterActivity(page);
  await visit(page, 1, 1, 0);
  await el(page, "step").click();
  await expect(el(page, "branch-result-signed")).toHaveText("0", pausing);
  await expect(el(page, "branch-taken")).toHaveAttribute("data-observed", "");
  await finish(page);

  for (const [n, sum] of [[1, 1], [4, 10], [10, 55]]) {
    await fillSource(page, input(fixed, n));
    await chooseChapterBreakpoint(page,"chapter-breakpoint");
    await startChapterActivity(page);
    await expect(el(page, "branch-result-signed")).toHaveText(String(sum), pausing);
    await expect(el(page, "branch-result-path")).toHaveText("No loop visit was captured in this run.");
    await expect(el(page, "loop-history")).toBeHidden();
    await finish(page);
  }
  await page.locator('[data-chapter-draft="explore"]').first().click();
  await expect(el(page, "source")).toHaveValue(starter);
});
