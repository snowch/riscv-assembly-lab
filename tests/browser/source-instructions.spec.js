// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { setTheme } from "./theme-control.js";

const starter = await readFile(new URL("../../content/opening/source-to-machine.s", import.meta.url), "utf8");
const field = (page, name) => page.locator(`[data-instruction-register="${name}"]`);

async function editConstant(page, value, expected) {
  const editor = page.locator(".cm-content");
  await editor.press("Control+Home");
  for (let i = 0; i < 4; i++) await editor.press("ArrowDown");
  await editor.press("End");
  const line = (await page.locator("#source").inputValue()).split("\n")[4];
  const immediate = line.split(",").at(-1).trim();
  for (let i = 0; i < immediate.length; i++) await editor.press("Shift+ArrowLeft");
  await page.keyboard.insertText(value);
  await expect(page.locator("#source")).toHaveValue(expected);
}

async function start(page) {
  await page.locator("#step").press("Enter");
  await expect(page.locator("#step")).toHaveText("Step instruction", { timeout: 45000 });
}

async function step(page) {
  // The keyboard control intentionally retains its label and focus while an
  // actual step is in flight. Wait for the new real PC and completed pause,
  // not for the unchanged button label (which can admit a duplicate press).
  const before=await field(page,"pc").textContent();
  await page.locator("#step").press("Enter");
  await expect(field(page,"pc")).not.toHaveText(before,{timeout:45000});
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(page.locator("#step")).toBeEnabled();
}

test("source-to-machine follows real mapped instructions, exports and rebuilds", async ({ page }, info) => {
  test.setTimeout(120000);
  await page.goto("/lessons/meet-the-machine/");
  const memoryPanel = page.locator("#machine-memory").locator("..");
  await expect(memoryPanel).toContainText("machine instruction names without shorthand aliases");
  await expect(memoryPanel).toContainText("The register name zero means x0.");
  await expect(page.locator("#restore")).toBeVisible();
  await page.getByRole("link", { name: /From assembly source to machine instructions/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("1.3 — From assembly source to machine instructions");
  await expect(page.locator("#source")).toHaveValue(starter);
  await start(page);
  const entry = BigInt(await field(page,"pc").textContent());
  const firstGroup = page.locator('.instruction-source-group[data-source-line="5"]');
  await expect(firstGroup.locator(".instruction-row")).toHaveCount(2);
  await expect(firstGroup.locator(".instruction-bytes")).toHaveText(["b7 12 00 00","9b 82 12 00"]);
  await expect(firstGroup.locator(".instruction-row").nth(0)).toHaveAttribute("aria-current","step");
  await expect(firstGroup.locator(".instruction-row").nth(0)).toHaveAttribute("data-address","0x"+entry.toString(16).padStart(16,"0"));
  await expect(page.locator(".cm-execution-line")).toContainText("li t0, 4097");
  await expect(page.locator("#instruction-object")).toHaveText(/^[1-9][0-9]* bytes$/);
  await expect(page.locator("#instruction-elf")).toContainText("ELF64 · RISC-V");
  await expect(page.locator("#instruction-entry")).toContainText(await field(page,"pc").textContent());
  await step(page);
  await expect(field(page,"t0")).toHaveText("4096");
  await expect(field(page,"pc")).toHaveText("0x"+(entry+4n).toString(16).padStart(16,"0"));
  await expect(firstGroup.locator(".instruction-row").nth(1)).toHaveAttribute("aria-current","step");
  await expect(firstGroup.locator('[aria-current="step"]')).toHaveCount(1);
  await expect(page.locator(".cm-execution-line")).toContainText("li t0, 4097");
  await step(page);
  await expect(field(page,"t0")).toHaveText("4097");
  await expect(field(page,"pc")).toHaveText("0x"+(entry+8n).toString(16).padStart(16,"0"));
  await expect(firstGroup.locator('[aria-current="step"]')).toHaveCount(0);
  await expect(page.locator('.instruction-source-group[data-source-line="6"] [aria-current="step"]')).toHaveAttribute("data-address","0x"+(entry+8n).toString(16).padStart(16,"0"));
  await expect(page.locator(".cm-execution-line")).toContainText("mv t1, t0");
  await step(page);
  await expect(field(page,"t1")).toHaveText("4097");
  await step(page);
  await expect(field(page,"t2")).toHaveText("4098");

  const elfDownload = page.waitForEvent("download");
  await page.locator("#download-elf").click();
  const elf = await readFile(await (await elfDownload).path());
  expect(elf.subarray(0,5)).toEqual(Buffer.from([127,69,76,70,2]));
  expect(elf.readUInt16LE(18)).toBe(243);
  expect(elf.readBigUInt64LE(24)).toBe(entry);
  const sourceDownload = page.waitForEvent("download");
  await page.locator("#download").click();
  expect(await readFile(await (await sourceDownload).path(),"utf8")).toBe(starter);

  if (info.project.name === "desktop") {
    await expect(page.locator(".opening-extra")).not.toHaveAttribute("open","");
    await page.locator(".opening-extra > summary").click();
    for (const width of [360,768,1024,1440]) {
      await page.setViewportSize({width,height:1000});
      for (const theme of ["light","dark"]) {
        await setTheme(page,theme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const arrowsFit = await page.locator(".instruction-build-path").evaluate((figure) => {
          const items = [...figure.querySelectorAll("li")];
          const narrow = matchMedia("(max-width:650px)").matches;
          return items.slice(0, -1).every((item, index) => {
            const arrow = item.querySelector("svg").getBoundingClientRect();
            const before = item.getBoundingClientRect(), after = items[index + 1].getBoundingClientRect();
            return narrow
              ? arrow.top >= before.bottom - 1 && arrow.bottom <= after.top + 1
              : arrow.left >= before.right - 1 && arrow.right <= after.left + 1;
          });
        });
        expect(arrowsFit).toBe(true);
        await page.screenshot({path:`.artifacts/source-to-machine-${width}-${theme}.png`,fullPage:true});
      }
    }
  }

  const short = starter.replace("4097","31");
  await editConstant(page,"31",short);
  await expect(page.locator("#instruction-observation")).toContainText("Source changed");
  await expect(page.locator(".instruction-row")).toHaveCount(0);
  await expect(page.locator("#download-elf")).toBeDisabled();
  await start(page);
  await expect(firstGroup.locator(".instruction-row")).toHaveCount(1);
  for (const [name,value] of [["t0","31"],["t1","31"],["t2","32"]]) {
    await step(page);
    await expect(field(page,name)).toHaveText(value);
  }
  await page.locator("#continue").click();
  await expect(page.locator("#instruction-output")).toContainText("No console output");

  const bad = short.replace("31","not_an_immediate");
  await editConstant(page,"not_an_immediate",bad);
  await page.locator("#step").click();
  await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:45000});
  await expect(page.locator("#diagnostic-lines")).toContainText("Error");
  await expect(page.locator(".instruction-row")).toHaveCount(0);
  await page.locator(".cm-content").press("Control+z");
  await expect(page.locator("#source")).toHaveValue(short);
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(short);
  const practical=starter.replace("4097","2048");
  await editConstant(page,"2048",practical);
  await start(page);
  await expect(firstGroup.locator(".instruction-row")).toHaveCount(2);
  for (let i=0;i<4;i++) await step(page);
  await expect(field(page,"t2")).toHaveText("2049");
  await page.locator("#stop").click();
});

test("edits during runner preparation cannot leave an old instruction listing", async ({ page }) => {
  await page.addInitScript(() => { window.SharedWorker = undefined; });
  const requested = Promise.withResolvers(), release = Promise.withResolvers();
  await page.route("**/as-new.wasm", async (route) => {
    requested.resolve();
    await release.promise;
    await route.continue().catch(() => {});
  });
  await page.goto("/lessons/source-to-machine/");
  await page.locator("#step").click();
  try {
    await requested.promise;
    await editConstant(page,"31",starter.replace("4097","31"));
    await expect(page.locator("#instruction-observation")).toContainText("Source changed");
  } finally {
    release.resolve();
  }
  await expect(page.locator(".instruction-row")).toHaveCount(0);
  await expect(page.locator("#instruction-elf")).toHaveText("—");
  await start(page);
  await expect(page.locator('.instruction-source-group[data-source-line="5"] .instruction-row')).toHaveCount(1);
  await step(page);
  await expect(field(page,"t0")).toHaveText("31");
  await page.locator("#stop").click();
  await expect(field(page,"pc")).toHaveText("—");
});
