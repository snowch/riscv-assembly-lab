// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { openTools } from "./editor-helpers.js";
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
  await expect(field(page,"a0-role")).toHaveText("File descriptor (1 = standard output)");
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
  const exitPC = await field(page,"pc").textContent();
  // This is the precise learner action specified in firstRun: Continue from exit.
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await expect(field(page,"observation")).toContainText("last observed pause, not exit register values");
  await expect(field(page,"pc")).toHaveText(exitPC);
  await expect(field(page,"a0")).toHaveText("0");
  await expect(field(page,"a7")).toHaveText("2");
  await expect(field(page,"a0-role")).toHaveText("Value");
}
async function capture(page, moment) {
  for (const width of [360,768,1024,1440]) {
    await page.setViewportSize({width,height:1000});
    for (const theme of ["light","dark"]) {
      await setTheme(page,theme);
      await page.locator(".cm-execution-line").scrollIntoViewIfNeeded();
      await page.locator(".cm-scroller").evaluate(el=>{el.scrollLeft=0;});
      await expect.poll(() => page.evaluate(() => {
        const line = document.querySelector(".cm-execution-line");
        const sourceLine = document.querySelector("#step-location").textContent.match(/source line (\d+)/)?.[1];
        const button = document.querySelector(`[data-breakpoint-line="${sourceLine}"]`);
        if (!line || !button) return false;
        const a=line.getBoundingClientRect(),b=button.getBoundingClientRect();
        return Math.abs(a.top+a.bottom-b.top-b.bottom)<4;
      }),{timeout:5000}).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await page.locator("#program-boundary").evaluate(figure => [...figure.querySelectorAll("svg")].every(arrow => {
        const a=arrow.getBoundingClientRect(), l=arrow.previousElementSibling.getBoundingClientRect(), r=arrow.nextElementSibling.getBoundingClientRect();
        return a.left >= l.right-1 && a.right <= r.left+1 && a.top>=l.top-1 && a.bottom<=l.bottom+1;
      }))).toBe(true);
      const geometry=await page.evaluate(() => {
        const editor=document.querySelector(".workspace > .editor-panel").getBoundingClientRect();
        const panel=document.querySelector("#program-state").getBoundingClientRect();
        const regions=document.querySelector("#program-source-regions").getBoundingClientRect();
        const work=document.querySelector("#workbench").getBoundingClientRect();
        return {topAligned: innerWidth<=950 || Math.abs(editor.top-panel.top)<3,
          notStretched: editor.bottom-regions.bottom<30,
          laterTasks: document.querySelector("#experiment").getBoundingClientRect().top>=work.bottom && document.querySelector("#independent-task").getBoundingClientRect().top>=work.bottom};
      });
      expect(geometry).toEqual({topAligned:true,notStretched:true,laterTasks:true});
      await expect(page.locator("#complete-program")).toBeHidden();
      await expect(page.locator("#complete-program-guide")).toBeHidden();
      await expect(page.locator("#experiment")).toBeVisible();
      await expect(page.locator("#independent-task")).toBeVisible();
      await expect(page.locator("#experiment a[href='#workbench']")).toBeVisible();
      await expect(page.locator("#independent-task a[href='#workbench']")).toBeVisible();
      await page.screenshot({path:`.artifacts/program-structure-${moment}-${width}-${theme}.png`,fullPage:true});
    }
  }
}

test("full program uses real xv6 calls, length and return values", async ({page}, info) => {
  test.setTimeout(180000);
  await page.goto("/lessons/program-structure/");
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(field(page,"break-write")).toBeChecked();
  await expect(field(page,"break-exit")).toBeChecked();
  await expect(page.locator(".cm-program-data").first()).toBeVisible();
  if (info.project.name === "desktop") {
    await openTools(page,"debugger");
    await page.locator("#step").click();
    await expect(field(page,"observation")).toHaveText("Paused at a user instruction.",{timeout:45000});
    await expect(field(page,"pc")).toHaveText(await field(page,"elf-entry").textContent());
    await expect(field(page,"initial-pc")).toHaveText(await field(page,"elf-entry").textContent());
    await capture(page,"entry");
    await page.locator("#stop").click();
    await page.getByRole("button",{name:"Tools",exact:true}).click();
  }
  await runWrite(page,"Hello, RISC-V!\n",15);
  await expect(field(page,"bytes")).toHaveText("48 65 6c 6c 6f 2c 20 52 49 53 43 2d 56 21 0a");
  await expect(field(page,"ascii")).toHaveText("Hello, RISC-V![LF]");
  if (info.project.name === "desktop") await capture(page,"write-return");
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
  await openTools(page,"debugger");
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await expect(field(page,"observation")).toHaveText("Program finished without a debugger pause.");
  expect(await field(page,"observed-output").textContent()).toBe("Assembly works!\n");
  await expect(field(page,"pc")).toHaveText("—");
});

test("edited descriptor error and non-write syscall use observed generic roles", async ({page}) => {
  test.setTimeout(120000);
  await page.goto("/lessons/program-structure/");
  await editLine(page,11,"    li a0, -1");
  await page.locator("#debug").click();
  await expect(field(page,"observation")).toHaveText("Paused before write.",{timeout:45000});
  await expect(field(page,"a0")).toHaveText("-1");
  await expect(field(page,"a0-role")).toHaveText("File descriptor (1 = standard output)");
  await expect(field(page,"a2")).toHaveText("15");
  await page.locator("#step").click();
  await expect(field(page,"observation")).toHaveText("Observed return to user code after write.",{timeout:45000});
  await expect(field(page,"a0")).toHaveText("-1");
  await expect(field(page,"a0-role")).toHaveText("Write return value (error)");
  expect(await field(page,"observed-output").textContent()).toBe("");
  await finish(page);
  await page.locator("#restore").click();
  await expect(page.locator("#source")).toHaveValue(starter);
  await editLine(page,14,"    li a7, 11                  # xv6 getpid");
  await page.locator("#debug").click();
  await expect(field(page,"observation")).toHaveText("Paused before ecall (xv6 service 11). This is not write or exit.",{timeout:45000});
  await expect(field(page,"break-write").locator("..")).toContainText("intended write");
  await expect(field(page,"a0-role")).toHaveText("Value");
  await expect(field(page,"a7-role")).toHaveText("xv6 service selector");
  await expect(page.locator("#program-boundary")).toHaveAttribute("data-phase","");
  await page.locator("#step").click();
  await expect(field(page,"observation")).toHaveText("Observed return to user code after ecall (xv6 service 11).",{timeout:45000});
  expect(BigInt(await field(page,"a0").textContent())).toBeGreaterThan(0n);
  await expect(field(page,"a0-role")).toHaveText("System call return value");
  expect(await field(page,"observed-output").textContent()).toBe("");
  await finish(page);
});

test("full-source lesson hides duplicate conversion resources but preserves project workflow",async({page})=>{
  await page.goto("/lessons/program-structure/");
  await expect(page.locator("#complete-program")).toBeHidden();
  await expect(page.locator("#complete-program-guide")).toBeHidden();
  const download=page.waitForEvent("download");
  await page.locator("#download").click();
  expect(await readFile(await (await download).path(),"utf8")).toBe(starter);
  await page.locator("#workspace-tools-toggle").click();
  await page.locator("#tab-projects").click();
  await page.locator("#new-project").click();
  await page.locator("#new-project-kind").selectOption("asm");
  await page.locator("#new-project-form button[type=submit]").click();
  await expect(page.locator("#new-project-dialog")).toBeHidden();
  await expect(page.locator(".project-intro-description")).toBeVisible();
  await expect(page.locator("#return-lesson")).toBeVisible();
  await expect(page.locator("#complete-program")).toBeVisible();
  await expect(page.locator("#complete-program-guide")).toBeVisible();
  await expect(page.locator("#program-state")).toBeHidden();
  await expect(page.locator("#program-boundary")).toBeHidden();
  await page.locator("#return-lesson").click();
  await expect(page.locator(".project-intro-description")).toBeHidden();
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(page.locator("#program-state")).toBeVisible();
  await expect(page.locator("#complete-program")).toBeHidden();
  await expect(page.locator("#complete-program-guide")).toBeHidden();
});
