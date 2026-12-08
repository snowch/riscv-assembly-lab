// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

test("the machine lesson follows real instruction pauses and clears stale state", async ({ page }, info) => {
  test.setTimeout(120000);
  await page.goto("/lessons/hello-world/");
  await page.getByRole("navigation", { name: "Lesson navigation" }).getByRole("link", { name: /Next lesson.*Meet the machine/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1.2 — Meet the machine");
  const firstAction = page.getByRole("region", { name: "Try it" });
  await expect(firstAction).toContainText("Choose Start stepping");
  await expect(page.locator("#experiment")).toContainText("change 4 to 9");
  await expect(page.locator("#independent-task")).toContainText("check that the program finishes");
  // The architect moved follow-up exercises after the initial workbench, not out
  // of the lesson. Check the new reading order and return-to-code navigation.
  expect(await firstAction.evaluate(item => Boolean(item.compareDocumentPosition(document.getElementById("workbench")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  for (const id of ["experiment","independent-task"]) {
    const section = page.locator("#"+id);
    expect(await section.evaluate(item=>Boolean(item.compareDocumentPosition(document.getElementById("workbench")) & Node.DOCUMENT_POSITION_PRECEDING))).toBe(true);
    await expect(section.locator('a[href="#workbench"]')).toBeVisible();
  }
  const field = (name) => page.locator(`[data-machine="${name}"]`);
  const step = page.locator("#step");
  await expect(field("pc")).toHaveText("—");
  await step.click();
  await expect(field("pc")).toHaveText(/^0x[0-9a-f]+$/, { timeout: 45000 });
  const entry = BigInt(await field("pc").textContent());
  const values = await Promise.all(["t0", "t1", "t2"].map((name) => field(name).textContent()));
  const expected = [...values];
  for (const [i, value] of [3, 4, 7].entries()) {
    await step.click();
    expected[i] = String(value);
    await expect(field("pc")).toHaveText("0x" + (entry + 4n * BigInt(i + 1)).toString(16).padStart(16,"0"));
    await expect(field("zero")).toHaveText("0");
    for (const [j,name] of ["t0","t1","t2"].entries()) await expect(field(name)).toHaveText(expected[j]);
    await expect(page.locator("#machine-memory [aria-current='step']")).toContainText(await field("pc").textContent());
    await expect(page.locator(".cm-execution-line")).toBeVisible();
  }
  if (info.project.name === "desktop") {
    for (const width of [360,768,1024,1440]) {
      await page.setViewportSize({width,height:1000});
      for (const theme of ["light","dark"]) {
        await setTheme(page,theme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({ path: `.artifacts/machine-state-${width}-${theme}.png`, fullPage: true });
      }
    }
  }
  await page.locator("#continue").click();
  await expect(page.locator("#machine-output")).toContainText("No console output");

  const source = await page.locator("#source").inputValue();
  const changed = source.replace("t1, x0, 4", "t1, x0, 9");
  await fillSource(page,changed);
  await expect(page.locator("#machine-observation")).toContainText("Source changed");
  await expect(field("t2")).toHaveText("—");
  await step.click();
  await expect(step).toHaveText("Step instruction", { timeout: 45000 });
  for (const register of ["t0","t1","t2"]) {
    await step.click();
    await expect(step).toHaveText("Step instruction");
    await expect(field(register)).toHaveText(register === "t0" ? "3" : register === "t1" ? "9" : "12");
  }
  await page.locator("#stop").click();
  await expect(field("pc")).toHaveText("—");
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(source);
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(changed);
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(changed);

  await fillSource(page, source.replace("t0, x0, 3", "t0, x0, 6").replace("t1, x0, 4", "t1, x0, 2"));
  await step.click();
  await expect(step).toHaveText("Step instruction", { timeout: 45000 });
  for (const register of ["t0", "t1", "t2"]) {
    await step.click();
    await expect(step).toHaveText("Step instruction");
    await expect(field(register)).toHaveText(register === "t0" ? "6" : register === "t1" ? "2" : "8");
  }
  await page.locator("#continue").click();
  await expect(page.locator("#machine-output")).toBeVisible();
});

test("an edit during real runner preparation cancels the old stepping session", async ({ page }) => {
  await page.addInitScript(() => {
    window.SharedWorker = undefined;
    // Keep the real worker and real fetch. Delay only delivery of its close
    // notification to reproduce a retry racing a cancelled preparation.
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(url, ...options) {
        super(url, ...options);
        this.runnerHost = String(url).includes("runner-host.js");
      }
      set onmessage(handler) {
        super.onmessage = event => {
          if (this.runnerHost && event.data?.closed)
            setTimeout(() => handler.call(this, event), 350);
          else handler.call(this, event);
        };
      }
      get onmessage() { return super.onmessage; }
    };
  });
  const requested = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route("**/as-new.wasm", async (route) => {
    requested.resolve();
    await release.promise;
    await route.continue().catch(() => {});
  });
  await page.goto("/lessons/meet-the-machine/");
  const step = page.locator("#step");
  const source = await page.locator("#source").inputValue();
  await step.click();
  try {
    await requested.promise;
    await fillSource(page, source.replace("t0, x0, 3", "t0, x0, 6"));
    await expect(page.locator("#machine-observation")).toContainText("Source changed");
  } finally {
    release.resolve();
  }
  await expect(page.locator('[data-machine="pc"]')).toHaveText("—");
  await expect(step).toBeEnabled();
  await step.click();
  await expect(step).toHaveText("Step instruction", { timeout: 45000 });
  await step.click();
  await expect(page.locator('[data-machine="t0"]')).toHaveText("6");
  await page.locator("#stop").click();
  await expect(page.locator('[data-machine="pc"]')).toHaveText("—");
});

test("stepping visibly waits for the runner and for each instruction without accepting duplicate commands", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    window.SharedWorker = undefined;
    // Delay delivery of one real step request, not the execution or its result.
    const NativeWorker = window.Worker;
    window.stepRequests = 0;
    window.Worker = class extends NativeWorker {
      postMessage(message, ...args) {
        if (message?.action === "step" && ++window.stepRequests === 1) {
          window.releaseStep = () => super.postMessage(message, ...args);
          return;
        }
        return super.postMessage(message, ...args);
      }
    };
  });
  const requested = Promise.withResolvers(), release = Promise.withResolvers();
  await page.route("**/as-new.wasm", async route => {
    requested.resolve();
    await release.promise;
    await route.continue().catch(() => {});
  });
  await page.goto("/lessons/meet-the-machine/");
  const step = page.locator("#step"), badge = page.locator("#state-badge");
  const pc = page.locator('[data-machine="pc"]');
  const stop = page.locator("#stop");
  const busy = async label => {
    await expect(step).toHaveText(label);
    await expect(step).toBeDisabled();
    await expect(step).toHaveAttribute("aria-busy", "true");
    await expect(step).toHaveCSS("cursor", "wait");
    await expect(stop).toBeEnabled();
    await expect(step).toBeFocused();
  };
  const repeat = async () => {
    // Exercise the actual activation guard, bypassing Playwright's disabled
    // check, as well as another keyboard activation of the focused button.
    await step.click({ force: true });
    await step.press("Enter");
  };
  const ready = async () => {
    await expect(badge).toHaveText("Paused", { timeout: 45000 });
    await expect(step).toHaveText("Step instruction");
    await expect(step).toBeEnabled();
    await expect(step).not.toHaveAttribute("aria-busy", "true");
    await expect(step).toBeFocused();
  };

  await expect(step).toHaveText("Start stepping");
  await step.press("Enter");
  try {
    await requested.promise;
    await busy("Preparing…");
    await repeat();
    await busy("Preparing…");
    await expect(pc).toHaveText("—");
  } finally {
    release.resolve();
  }
  await ready();
  const entry = BigInt(await pc.textContent());
  expect(entry).toBe(0x10000n);
  expect(await page.evaluate(() => window.stepRequests)).toBe(0);

  await step.press("Enter");
  await expect.poll(() => page.evaluate(() => window.stepRequests)).toBe(1);
  try {
    await busy("Stepping…");
    await repeat();
    await busy("Stepping…");
    expect(await page.evaluate(() => window.stepRequests)).toBe(1);
  } finally {
    await page.evaluate(() => window.releaseStep());
  }
  await ready();
  await expect(pc).toHaveText("0x" + (entry + 4n).toString(16).padStart(16, "0"));
  await expect(page.locator('[data-machine="t0"]')).toHaveText("3");

  await step.press("Enter");
  await ready();
  expect(await page.evaluate(() => window.stepRequests)).toBe(2);
  await expect(pc).toHaveText("0x" + (entry + 8n).toString(16).padStart(16, "0"));
  await expect(page.locator('[data-machine="t1"]')).toHaveText("4");
  await stop.click();
  await expect(step).toHaveText("Start stepping");
  await expect(step).toBeEnabled();
});
