import { test, expect } from "@playwright/test";
import { fillSource } from "../../tests/browser/editor-helpers.js";
import { setTheme } from "../../tests/browser/theme-control.js";

test("saved exact release executes real edited results on all four reference routes offline", async ({ page, context }) => {
  test.setTimeout(300000);
  const base = process.env.REFERENCE_BASE;
  const release = process.env.REFERENCE_RELEASE;
  expect(release).toMatch(/^[a-f0-9]{64}$/);
  const assertRelease = () => expect(page.locator('meta[name="gpu-release"]')).toHaveAttribute("content", release);
  await page.goto(base);
  await assertRelease();
  await page.locator("#app-status-open").click();
  await page.locator("#download-update").click();
  await expect(page.locator("#version-status")).toContainText("Downloaded and ready", { timeout: 180000 });
  await page.screenshot({ path: ".artifacts/final-reference-offline/offline-saved.png" });
  await context.setOffline(true);
  const open = async route => {
    await page.goto(base + "lessons/" + route + "/");
    await assertRelease();
    await setTheme(page, "dark");
    await expect(page.locator("#source")).toHaveValue(/_start/);
    return page.locator("#source").inputValue();
  };
  const hex = name => page.locator(`[data-number-register="${name}"] [data-read="hex"]`);
  await page.setViewportSize({ width: 768, height: 1024 });
  let source = await open("hello-world");
  await fillSource(page, source.replace("Hello, RISC-V!", "Assembly works!"));
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(page.locator("#console")).toHaveJSProperty("textContent", "Assembly works!\n");
  await expect(page.locator("#opening-check-status")).toContainText("Practical check complete");
  await page.screenshot({ path: ".artifacts/final-reference-offline/offline-hello.png" });

  source = await open("read-bits");
  await fillSource(page, source.replace("0x2a", "0xff"));
  await page.locator("#run").click();
  await expect(hex("t2")).toHaveText("0x000000000000010f", { timeout: 45000 });
  await expect(page.locator("#number-observation-status")).toContainText("at inspect_result");
  await page.screenshot({ path: ".artifacts/final-reference-offline/offline-bits.png" });
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 45000 });
  await expect(hex("t2")).toHaveText("—");

  source = await open("add-inside-processor");
  await fillSource(page, source.replace("x0, 7", "x0, 8"));
  await page.locator("#debug").click();
  await expect(page.locator("#add-immediate")).toHaveText("Actual inputs: t0 = 8 · t1 = 5", { timeout: 45000 });
  await page.locator("#step").click();
  await expect(page.locator("#add-immediate")).toHaveText("ADD: 8 + 5 → t2 = 13", { timeout: 45000 });
  await page.screenshot({ path: ".artifacts/final-reference-offline/offline-add.png" });
  await page.locator("#stop").click();

  source = await open("one-pattern-two-readings");
  await fillSource(page, source.replace("x0, 5", "x0, 7"));
  await page.locator("#step").click();
  await expect(page.locator("#number-observation-status")).toContainText("Actual paused PC", { timeout: 45000 });
  for (const [name, value] of [
    ["t0", "0x0000000000000007"], ["t1", "0xfffffffffffffff8"], ["t2", "0xfffffffffffffff9"],
  ]) {
    await page.locator("#step").click();
    await expect(hex(name)).toHaveText(value, { timeout: 45000 });
  }
  await expect(page.locator("#number-step-summary")).toContainText("t2: signed -7");
  await page.screenshot({ path: ".artifacts/final-reference-offline/offline-signed.png" });
  await page.locator("#stop").click();
  await expect(page.locator("#number-step-summary")).toBeHidden();
  await context.setOffline(false);
});
