import { setTheme } from "./theme-control.js";
// Copyright © 2026 Christopher Snow
import { test, expect } from "@playwright/test";
import {fillSource,openTools} from "./editor-helpers.js";
import {chooseChapterBreakpoint,startChapterActivity} from "./chapter2-actions.js";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
let server, base;
test.beforeAll(async () => {
  const root = path.resolve(".build/site");
  server = http.createServer(async (req, res) => {
    try {
      let name = new URL(req.url, "http://local").pathname;
      if (name.endsWith("/")) name += "index.html";
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html",
          ".js": "text/javascript",
          ".mjs": "text/javascript",
          ".json": "application/json",
          ".css": "text/css",
          ".svg": "image/svg+xml",
          ".wasm": "application/wasm",
        }[path.extname(name)] || "application/octet-stream",
      );
      res.end(await fs.readFile(path.join(root, name)));
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = "http://127.0.0.1:" + server.address().port;
});
test.afterAll(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
});
test("built header preserves System preference and follows the rendered device theme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(base + "/lessons/add-subtract/");
  await expect(page.locator("#header-theme-toggle")).toBeEnabled();
  await setTheme(page, "dark");
  const dark = await page
    .locator("body")
    .evaluate((node) => getComputedStyle(node).backgroundColor);
  await setTheme(page, "light");
  const light = await page
    .locator("body")
    .evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(dark).not.toBe(light);
  await setTheme(page, "system");
  await expect(page.locator("body")).toHaveCSS("background-color", dark);
  await expect(page.locator("#header-theme-toggle")).toHaveAccessibleName(
    "Switch to light theme",
  );
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("body")).toHaveCSS("background-color", light);
  await expect(page.locator("#header-theme-toggle")).toHaveAccessibleName(
    "Switch to dark theme",
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "system");
  await expect(page.locator("body")).toHaveCSS("background-color", light);
});
test("compact global tool badges preserve the common header layout, names and keyboard access", async ({ page }, info) => {
  await page.goto(base + "/lessons/program-structure/");
  const runner = page.locator("#code-runner-open");
  const offline = page.locator("#app-status-open");
  await expect(runner).toHaveAccessibleName("Code runner: not initialised");
  await expect(runner.locator("#runner-summary")).toBeHidden();
  await expect(offline).toHaveAccessibleName("App status and offline access");
  await expect(runner.locator(".lab-header-visual .lab-header-badge")).toHaveAttribute("data-badge", "neutral");
  for (const width of [320,360,390,720,768,1440]) {
    await page.setViewportSize({width,height: 900});
    for (const theme of ["light","dark"]) {
      await setTheme(page,theme);
      await expect(runner.locator(".lab-runner-label")).toBeVisible();
      await expect(offline.locator(".lab-header-label")).toBeVisible();
      const layout = await page.locator("body > header").evaluate(header => {
        const rect = el => el.getBoundingClientRect();
        const controls = [...header.querySelectorAll("nav button")].filter(el => rect(el).width);
        const badges = [...header.querySelectorAll(".lab-header-badge")];
        return {
          height: rect(header).height,
          overflow: controls.some(el => rect(el).left < 0 || rect(el).right > innerWidth),
          small: controls.some(el => rect(el).width < 44 || rect(el).height < 44),
          overlap: controls.some((el,i) => controls.slice(i+1).some(other =>
            rect(el).left < rect(other).right && rect(el).right > rect(other).left &&
            rect(el).top < rect(other).bottom && rect(el).bottom > rect(other).top)),
          badges: badges.map(el => ({
            width:rect(el).width,height:rect(el).height,
            right:rect(el).right-rect(el.parentElement).right,
            bottom:rect(el).bottom-rect(el.parentElement).bottom,
            hidden:el.getAttribute("aria-hidden"), focusable:el.tabIndex>=0
          }))
        };
      });
      expect(layout).toMatchObject({overflow:false,small:false,overlap:false});
      // Preserve the accepted composition's editor-visible 360px viewport.
      if (width===360) expect(layout.height).toBeLessThanOrEqual(113);
      expect(layout.badges.length).toBeGreaterThanOrEqual(1);
      for(const badge of layout.badges)
        expect(badge).toEqual({width:15,height:15,right:5,bottom:3,hidden:"true",focusable:false});
    }
  }
  await runner.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#code-runner-dialog [data-state]")).toHaveText("Stopped");
  await page.keyboard.press("Escape");
  await expect(runner).toBeFocused();
  if (info.project.name === "phone") {
    await page.setViewportSize({width:390,height:844});
    await runner.tap();
    await expect(page.locator("#code-runner-dialog [data-state]")).toHaveText("Stopped");
    expect(await page.locator("#code-runner-dialog").evaluate(el => {
      const style = getComputedStyle(el), select = el.querySelector("#runner-idle");
      const available = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return select.getBoundingClientRect().width >= available - 2;
    })).toBe(true);
    await page.locator("#code-runner-dialog [data-close]").tap();
    await offline.tap();
    await expect(page.locator("#app-status-dialog")).toBeVisible();
    await page.locator("#app-status-close").tap();
  }
});

test("runner settings close preserves focus already moved to the editor", async ({
  page,
}) => {
  await page.goto(base + "/lessons/add-subtract/");
  const opener = page.locator("#code-runner-open");
  const dialog = page.locator("#code-runner-dialog");
  const editor = page.locator("#source-editor .cm-content");
  await opener.click();
  await dialog.locator("[data-close]").click();
  await expect(opener).toBeFocused();

  await opener.click();
  // Dismiss the popover and move focus in the same task; the asynchronous
  // native toggle event must not steal focus from the editor.
  await dialog.evaluate(async (settings) => {
    const closed = new Promise((resolve) =>
      settings.addEventListener("toggle", resolve, { once: true }),
    );
    settings.querySelector("[data-close]").click();
    document.querySelector("#source-editor .cm-content").focus();
    await closed;
  });
  await expect(editor).toBeFocused();
  await editor.press("Control+a");
  await page.keyboard.insertText("li t0,19");
  await expect(page.locator("#source")).toHaveValue("li t0,19");
});

test("header tools, explicit runner preparation, saved work and complete fresh-tab offline execution", async ({
  page,
  context,
}) => {
  test.setTimeout(240000);
  const errors = [],
    wasm = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().endsWith(".wasm")) wasm.push(r.url());
  });
  await page.goto(base + "/lessons/program-structure/");
  await expect(page.locator("#run")).toBeEnabled();
  await expect(page.locator("#app-status-open")).toBeVisible();
  await expect(page.locator("#open-calculator")).toBeEnabled();
  await expect(page.locator("#open-reference")).toBeEnabled();
  expect(wasm).toEqual([]);
  await openTools(page,"output");
  await expect(page.locator("#run")).toBeVisible();
  await page.locator("#run").click();
  await expect(page.locator("#runner-intro")).toBeVisible();
  expect(
    await page.locator("#runner-intro").evaluate((n) => n.matches(":modal")),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator("#run")).toBeEnabled();
  expect(wasm).toEqual([]);
  await page.locator("#open-calculator").click();
  await expect(page.locator("#calculator-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#open-reference").click();
  await expect(page.locator("#instruction-reference")).toBeVisible();
  await page.keyboard.press("Escape");
  const headerHeight = (await page.locator("body > header").boundingBox()).height;
  await page.locator("#code-runner-open").click();
  await page.locator("#code-runner-dialog [data-start]").click();
  await expect(page.locator("#runner-summary")).toHaveText("Ready", {
    timeout: 120000,
  });
  await expect(page.locator("#code-runner-dialog [data-close]")).toBeFocused();
  await expect(page.locator("#code-runner-open")).toHaveAccessibleName("Code runner: ready");
  await expect(page.locator("#code-runner-open .lab-header-badge")).toHaveAttribute("data-badge","ready");
  await page.locator("#runner-idle").selectOption("60");
  await page.locator("#code-runner-dialog [data-close]").click();
  expect((await page.locator("body > header").boundingBox()).height).toBe(headerHeight);
  const edited=(await page.locator("#source").inputValue()).replace("Hello, RISC-V!","Edited result 42");
  await fillSource(page,edited);
  await openTools(page,"output");
  await expect(page.locator("#run")).toBeVisible();
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {
    timeout: 60000,
  });
  await expect(page.locator("#console")).toContainText("Edited result 42");
  await expect(page.locator("#code-runner-open")).toHaveAccessibleName("Code runner: ready");
  await expect(page.locator("#runner-intro")).toBeHidden();
  await page.locator("#lesson-complete").check();
  const loaded = wasm.length;
  await page.evaluate(async () => {
    await (
      await import(
        document.querySelector("meta[name=gpu-base]").content +
          "releases/" +
          document.querySelector("meta[name=gpu-release]").content +
          "/experiment-state.mjs"
      )
    ).saveReadingState();
  });
  await page.reload();
  await expect(page.locator("#console")).toContainText("Edited result 42");
  await expect(page.locator("#source")).toHaveValue(edited);
  await expect(page.locator("#lesson-complete")).toBeChecked();
  await openTools(page,"output");
  await expect(page.locator("#run")).toBeVisible();
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {
    timeout: 60000,
  });
  expect(wasm.length).toBe(loaded);
  await page.locator("#code-runner-open").click();
  await page.locator("#code-runner-dialog [data-stop]").click();
  await expect(page.locator("#runner-summary")).toHaveText("Stopped");
  await expect(page.locator("#code-runner-open")).toHaveAccessibleName("Code runner: not initialised");
  await page.locator("#code-runner-dialog [data-close]").click();
  expect((await page.locator("body > header").boundingBox()).height).toBe(headerHeight);
  await expect(page.locator("#console")).toContainText("Edited result 42");
  await page.locator("#app-status-open").click();
  await expect(page.locator("#download-update")).toHaveText(
    "Save offline copy",
  );
  await page.locator("#download-update").click();
  await expect(page.locator("#version-status")).toContainText(
    "Downloaded and ready",
    { timeout: 120000 },
  );
  await page.locator("#app-status-close").click();
  await expect(page.locator("#app-status-open .lab-header-badge")).toHaveAttribute("data-badge","saved");
  await context.setOffline(true);
  const plane = await context.newPage();
  await plane.goto(base + "/lessons/compare-same-bits/");
  await expect(plane.locator("#run")).toBeEnabled();
  await chooseChapterBreakpoint(plane,"chapter-breakpoint");
  await startChapterActivity(plane);
  await expect(plane.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
  await expect(plane.locator("#code-runner-open")).toHaveAccessibleName("Code runner: busy");
  await expect(plane.locator("#code-runner-open .lab-header-badge")).toHaveAttribute("data-badge","busy");
  await expect(plane.locator('[data-number-register="t2"] [data-read="unsigned"]')).toHaveText("1");
  await plane.locator("#continue").click();
  await expect(plane.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
  await expect(plane.locator("#code-runner-open")).toHaveAccessibleName("Code runner: ready");
  await expect(plane.locator("#open-calculator")).toBeEnabled();
  await plane.locator("#open-reference").click();
  await expect(plane.locator("#instruction-reference")).toBeVisible();
  await plane.keyboard.press("Escape");
  await plane.close();
  await context.setOffline(false);
  for (const width of [390, 820, 1440])
    for (const theme of ["light", "dark"]) {
      await page.setViewportSize({ width, height: 1000 });
      await setTheme(page, theme);
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      ) {
        console.log(
          "OVERFLOW",
          width,
          theme,
          await page.evaluate(() =>
            [...document.querySelectorAll("body *")]
              .map((e) => ({
                id: e.id,
                class: String(e.className),
                width: e.getBoundingClientRect().width,
                right: e.getBoundingClientRect().right,
              }))
              .filter((e) => e.width && e.right > innerWidth + 1)
              .slice(0, 12),
          ),
        );
        await page.screenshot({
          path: ".artifacts/shared-overflow-" + width + ".png",
          fullPage: true,
        });
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        `${width} ${theme}`,
      ).toBe(false);
    }
  expect(errors).toEqual([]);
});

test("common Hello World reuses prepared tools, runs edited source and restores its observed output", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  await context.addInitScript(() =>
    localStorage.setItem("riscv-assembly-lab:runner-intro:1", "1"),
  );
  await page.goto(base + "/lessons/hello-world/");
  await expect(page.locator("#run")).toBeEnabled();
  await expect(page.locator("#app-status-open")).toBeVisible();
  await expect(page.locator("#code-runner-open")).toBeVisible();
  const source = (await page.locator("#source").inputValue()).replace(
    "Hello, RISC-V!",
    "Hello, learner!",
  );
  await page.locator("#source-editor .cm-content").fill(source);
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {
    timeout: 60000,
  });
  await expect(page.locator("#console")).toContainText("Hello, learner!");
  await page.evaluate(async () => {
    const base = new URL(
        document.querySelector("meta[name=gpu-base]").content,
        location.href,
      ),
      release = document.querySelector("meta[name=gpu-release]").content;
    await (
      await import(
        new URL("releases/" + release + "/experiment-state.mjs", base)
      )
    ).saveReadingState();
  });
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(source);
  await expect(page.locator("#console")).toContainText("Hello, learner!");
  await expect(page.locator("#run-status")).toContainText(
    "Earlier result restored",
  );
});

test("first save before any run supports a cold unvisited lesson with the host unreachable", async ({
  page,
  context,
}) => {
  test.setTimeout(240000);
  const wasm = [];
  const failed = [];
  context.on("response", (response) => {
    if (response.status() >= 400)
      failed.push([response.status(), response.url()]);
  });
  page.on("request", (r) => {
    if (r.url().endsWith(".wasm")) wasm.push(r.url());
  });
  await page.goto(base + "/");
  await expect(page.locator("#app-status-open")).toBeVisible();
  expect(wasm).toEqual([]);
  await page.locator("#app-status-open").click();
  await page.locator("#download-update").click();
  await expect(page.locator("#version-status")).toContainText(
    "Downloaded and ready",
    { timeout: 120000 },
  );
  console.log("COLD_OFFLINE", "downloaded");
  const port = server.address().port;
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  try {
    await context.setOffline(true);
    console.log("COLD_OFFLINE", "host closed, context offline");
    const plane = await context.newPage();
    await plane.goto(base + "/lessons/add-subtract/");
    console.log("COLD_OFFLINE", "canonical source loaded");
    await chooseChapterBreakpoint(plane,"chapter-breakpoint");
    await startChapterActivity(plane);
    await expect(plane.locator("#runner-intro")).toBeVisible();
    await plane.locator("#runner-intro [data-continue]").click();
    console.log("COLD_OFFLINE", "run authorized");
    await expect(plane.locator("#state-badge")).toHaveText("Paused",{timeout:90000});
    await expect(plane.locator("#t2-decimal")).toHaveText("12", {
      timeout: 90000,
    });
    console.log("COLD_OFFLINE", "actual t2=12");
    await plane.locator("#open-reference").click();
    await expect(plane.locator("#instruction-reference")).toBeVisible();
    await plane.keyboard.press("Escape");
    await plane.locator("#open-calculator").click();
    await expect(plane.locator("#calculator-dialog")).toBeVisible();
    expect(failed).toEqual([]);
    console.log("COLD_OFFLINE", "reference and calculator visible");
    await plane.close();
  } finally {
    await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
    await context.setOffline(false);
  }
});
