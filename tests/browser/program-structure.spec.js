// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { setTheme } from "./theme-control.js";
const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const field = (page, id) => page.locator("#program-" + id);
async function editLine(page, n, replacement) {
  const editor = page.locator(".cm-content");
  await editor.press("Control+Home");
  for (let i = 1; i < n; i++) await editor.press("ArrowDown");
  await editor.press("End");
  const original = (await page.locator("#source").inputValue()).split("\n")[n-1];
  for (let i = 0; i < original.length; i++) await editor.press("Shift+ArrowLeft");
  await page.keyboard.insertText(replacement);
}
async function runWrite(page, message, length) {
  await page.locator("#debug").click();
  await expect(field(page,"observation")).toHaveText("Paused before write.", {timeout:45000});
  await expect(field(page,"a0")).toHaveText("1");
  await expect(field(page,"a7")).toHaveText("16");
  await expect(field(page,"a2")).toHaveText(String(length));
  await expect(field(page,"a1")).toHaveText(await field(page,"message-address").textContent());
  await expect(field(page,"pc")).toHaveText(await field(page,"address-write").textContent());
  await expect(field(page,"break-write").locator("..")).toHaveClass(/program-active/);
  await expect(field(page,"initial-pc")).toHaveText(await field(page,"elf-entry").textContent());
  expect(BigInt(await field(page,"initial-sp").textContent())).toBeGreaterThan(0n);
  await page.locator("#step").click();
  await expect(field(page,"observation")).toHaveText("Observed return to user code after write.", {timeout:45000});
  await expect(field(page,"a0")).toHaveText(String(length));
  await expect(field(page,"observed-output")).toHaveText(message, {useInnerText:false});
  expect(await field(page,"observed-output").textContent()).toBe(message);
  await expect(field(page,"output-detail")).toContainText(length+" bytes in displayed UTF-8 output");
}
async function finish(page) {
  await page.locator("#continue").click();
  await expect(field(page,"observation")).toHaveText("Paused before exit.", {timeout:45000});
  await expect(field(page,"a0")).toHaveText("0");
  await expect(field(page,"a7")).toHaveText("2");
  await expect(field(page,"break-exit").locator("..")).toHaveClass(/program-active/);
  await expect(field(page,"pc")).toHaveText(await field(page,"address-exit").textContent());
  await page.locator("#step").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await expect(field(page,"observation")).toContainText("last observed pause");
}
test("full program uses real xv6 calls, length and return values", async ({page}, info) => {
  test.setTimeout(180000);
  await page.goto("/lessons/program-structure/");
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(field(page,"break-write")).toBeChecked();
  await expect(field(page,"break-exit")).toBeChecked();
  await expect(page.locator(".cm-program-data").first()).toBeVisible();
  await runWrite(page,"Hello, RISC-V!\n",15);
  await expect(field(page,"bytes")).toHaveText("48 65 6c 6c 6f 2c 20 52 49 53 43 2d 56 21 0a");
  await expect(field(page,"ascii")).toHaveText("Hello, RISC-V![LF]");
  if (info.project.name === "desktop") {
    for (const width of [360,768,1024,1440]) {
      await page.setViewportSize({width,height:1000});
      for (const theme of ["light","dark"]) {
        await setTheme(page,theme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({path:`.artifacts/program-structure-${width}-${theme}.png`,fullPage:true});
      }
    }
  }
  await finish(page);
  for (const [message, length, explicit, output] of [
    ["Assembly works!",16,false,"Assembly works!\n"],
    ["Hi!",4,true,"Hi!\n"],
    ["Bye!",4,true,"Bye!"],
    ["Bye!",5,false,"Bye!\n"],
  ]) {
    await editLine(page,4,'    .ascii "'+message+'\\n"');
    await editLine(page,13,starter.split("\n")[12].replace("message_length",explicit?"4":"message_length"));
    await expect(field(page,"observation")).toContainText("Source changed");
    expect(await field(page,"observed-output").textContent()).toBe("");
    await runWrite(page,output,length);
    await finish(page);
  }
  await editLine(page,13,"    invalid_instruction");
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:45000});
  await expect(page.locator("#diagnostic-lines")).toContainText("Error");
  await page.locator(".cm-content").press("Control+z");
  const restored = starter.replace("Hello, RISC-V!","Bye!");
  await expect(page.locator("#source")).toHaveValue(restored);
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(restored);
  await runWrite(page,"Bye!\n",5);
  await page.locator("#stop").click();
  await expect(field(page,"pc")).toHaveText("—");
});

test("keyboard breakpoint controls and preparation cancellation keep observations current", async ({page}) => {
  await page.addInitScript(() => { window.SharedWorker = undefined; });
  const requested = Promise.withResolvers(), release = Promise.withResolvers();
  await page.route("**/as-new.wasm", async route => {
    requested.resolve();
    await release.promise;
    await route.continue().catch(() => {});
  });
  await page.goto("/lessons/program-structure/");
  const write=field(page,"break-write");
  await write.focus();
  await write.press("Space");
  await expect(write).not.toBeChecked();
  await write.press("Space");
  await expect(write).toBeChecked();
  await page.locator("#debug").press("Enter");
  try {
    await requested.promise;
    await editLine(page,4,'    .ascii "Assembly works!\\n"');
    await expect(field(page,"observation")).toContainText("Source changed");
    await expect(field(page,"address-write")).toHaveText("Not resolved");
    await expect(field(page,"pc")).toHaveText("—");
  } finally { release.resolve(); }
  await expect(write).toBeChecked();
  await runWrite(page,"Assembly works!\n",16);
  await page.locator("#stop").click();
  await expect(field(page,"pc")).toHaveText("—");
  await expect(field(page,"observation")).toContainText("Stopped");
});

test("restoring and undoing the full source retains the lesson draft and call breakpoints", async ({page}) => {
  await page.goto("/lessons/program-structure/");
  const draft = starter.replace("Hello, RISC-V!","Assembly works!");
  await editLine(page,4,'    .ascii "Assembly works!\\n"');
  await expect(page.locator("#source")).toHaveValue(draft);
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(page.locator("#restore")).toHaveText("Undo restore");
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(draft);
  await expect(field(page,"break-write")).toBeChecked();
  await expect(field(page,"break-exit")).toBeChecked();
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(draft);
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await expect(field(page,"observation")).toHaveText("Program finished without a debugger pause.");
  expect(await field(page,"observed-output").textContent()).toBe("Assembly works!\n");
  await expect(field(page,"pc")).toHaveText("—");
});
