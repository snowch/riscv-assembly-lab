import { setTheme } from "./theme-control.js";
// Copyright © 2026 Christopher Snow
import {
  fillSource,
  selectedSource,
  openTools,
  openPlaygroundExample,
  choosePlaygroundExample,
} from "./editor-helpers.js";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {canonical,source as currentSource,reading,program,addProgram,runResult,finish,activity,selectResult,badge} from "./final-clean-break-actions.js";
import {startChapterActivity} from "./chapter2-actions.js";
const replacements=["add-subtract","carry-overflow","change-selected-bits","shift-and-sign","compare-same-bits","branch-next-pc","loop-sum","multiply-halves","divide-and-remainder","array-indexing","debug-statistics","mixed-project-repair","stack-frame","leaf-call","hello-world","program-structure","write-your-own-program","boot-print","uart-timer-counter","port-statistics","one-pattern-two-readings"];
const retired=["addition-wraps","carry-without-flags","signed-overflow","elapsed-time","bit-masks","set-clear-toggle","logical-shifts","arithmetic-shifts","compare-values","signed-unsigned-comparison","branch-paths","choosing-maximum","counting-up","counting-down","test-before-body","products","high-products","division-remainders","safe-scaling","debug-loop-boundary","debug-return-address","c-loops","checked-addition","complete-assembly-program","trip-computer","boot-trip-computer","twos-complement","riscv-and-arm"];
const go = async (page, id) => {
  await page.goto("/lessons/" + id + "/");
  await expect(page.locator("#run")).toBeEnabled();
};

test("every still-active legacy lesson has readable, connected course views in both themes", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const catalogue=await page.request.get("/course/catalog.json").then(r=>r.json());
  expect(catalogue).toHaveLength(118);
  for(const id of retired)expect((await page.request.get("/lessons/"+id+"/")).status(),id).toBe(404);
  for (const id of replacements) {
    const lesson=catalogue.find(l=>l.id===id);expect(lesson,id).toBeTruthy();
    await page.goto("/lessons/"+id+"/");
    await expect(page.locator("h1")).toContainText(lesson.title);
    const label=lesson.title.startsWith(lesson.unit+" — ")?lesson.title:lesson.unit+" — "+lesson.title;
    await expect(page.locator('a[aria-current="page"]')).toHaveText(label);
    await expect(page.locator("#course-toggle")).toBeEnabled();
    await expect(page.locator(".lesson-navigation")).toBeVisible();
    for (const theme of ["light", "dark"]) {
      await setTheme(page, theme);
      const problems = await page.evaluate(() => {
        const issues = [];
        if (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
        )
          issues.push("page overflow");
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
        );
        let node;
        while ((node = walker.nextNode())) {
          if (!node.textContent.trim()) continue;
          const el = node.parentElement,
            style = getComputedStyle(el);
          if (!el.getClientRects().length || style.visibility === "hidden")
            continue;
          if (parseFloat(style.fontSize) < 11)
            issues.push("small text: " + node.textContent.slice(0, 35)+" ("+el.tagName+"#"+el.id+"."+el.className+" "+style.fontSize+")");
        }
        return issues;
      });
      expect(problems, lesson.id + " " + theme).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});

test("step, continue, challenge feedback and case inspection use actual observations", async ({
  page,
}) => {
  test.setTimeout(90000);
  await canonical(page);
  const starter=await currentSource(page).inputValue();
  await startChapterActivity(page);await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await expect(reading(page,"t0")).toHaveText("7");
  await page.locator("#step").click();await expect(reading(page,"t2")).toHaveText("12");
  await page.locator("#stop").click();
  await activity(page,"exercise");
  const wrong=await currentSource(page).inputValue();
  await runResult(page);await expect(reading(page,"t2")).toHaveText("15");
  await fillSource(page,wrong.replace("addi t2, t2, 3","addi t2, t2, -3"));
  await expect(reading(page,"t2")).toHaveText("—");
  await runResult(page);await expect(reading(page,"t2")).toHaveText("9");
  await finish(page);await expect(reading(page,"t2")).toHaveText("—");
  await activity(page,"explore");await expect(currentSource(page)).toHaveValue(starter);

});

test("canonical memory view preserves actual source and addressed byte observations", async ({page},info) => {
  await page.goto("/lessons/load-store-eight-bytes/");
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(page.locator("#ldst-calc")).toContainText("+ (8)");
  const values=page.locator("#ldst-bytes .ldst-byte-value");
  await expect(values.nth(8)).toHaveText("88");
  await expect(values.nth(16)).toHaveText("00");
  await page.locator("#step").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused");
  await expect(page.locator("#ldst-calc")).toContainText("+ (16)");
  await page.locator("#step").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused");
  await expect(values.nth(8)).toHaveText("88");
  await expect(values.nth(16)).toHaveText("88");
  await page.locator("#ldst-last summary").click();
  await expect(page.locator("#ldst-before")).toContainText("00");
  await expect(page.locator("#ldst-after")).toContainText("88");
  await page.screenshot({path:".artifacts/"+info.project.name+"-course-memory.png",fullPage:true,animations:"disabled"});
});

test("C really compiles, exports complete source and reports source-line errors", async ({
  page,
}) => {
  await openPlaygroundExample(page, "c-return-values");
  const projectId=await page.locator("#project-picker").inputValue();
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {
    timeout: 45000,
  });
  await expect(page.locator("#compiled-assembly")).not.toHaveText(
    "Not compiled yet.",
  );
  await expect(page.locator("#compiled-source")).toHaveText(
    await page.locator("#source").inputValue(),
  );
  await openTools(page,"program");
  if(!await page.locator("#complete-program").evaluate(el=>el.open))await page.locator("#complete-program > summary").click();
  const pending = page.waitForEvent("download");
  await page.locator("#download-complete").click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe(projectId+"-complete.zip");
  const bytes = await readFile(await download.path());
  const files = {};
  let offset = 0;
  while (bytes.readUInt32LE(offset) === 0x04034b50) {
    const size = bytes.readUInt32LE(offset + 18),
      nameLength = bytes.readUInt16LE(offset + 26),
      extra = bytes.readUInt16LE(offset + 28),
      name = bytes.subarray(offset + 30, offset + 30 + nameLength).toString();
    const start = offset + 30 + nameLength + extra;
    files[name] = bytes.subarray(start, start + size).toString();
    offset = start + size;
  }
  expect(files["lesson.c"]).toBe(await page.locator("#source").inputValue());
  expect(files["support.s"]).toContain("call lesson");
  expect(files["user.ld"]).toContain("0x10000");
  await fillSource(
    page,
    "long lesson(long a,long b) {\n return missing_name;\n}",
  );
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Error", {
    timeout: 30000,
  });
  await expect(page.locator("#diagnostic-lines")).toContainText("main.c:2:");
  await page.locator(".diagnostic-link").first().click();
  expect(await selectedSource(page)).toContain("missing_name");
  await expect(page.locator("#a0-decimal")).toHaveText("—");
});

test("completion and independent drafts survive navigation without forcing progress gates", async ({
  page,
}) => {
  await canonical(page);
  const contents = page.locator("#course-navigation");
  await expect(contents).toBeHidden();
  await expect(page.locator("#course-toggle")).toBeEnabled();
  await page.locator("#course-toggle").focus();
  await page.keyboard.press("Enter");
  await expect(contents).toBeVisible();
  await expect(page.locator('a[aria-current="page"]')).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(contents).toBeHidden();
  const originalViewport = page.viewportSize();
  await page.setViewportSize({
    width: originalViewport.width > 950 ? 800 : 1100,
    height: originalViewport.height,
  });
  await expect(contents).toBeHidden();
  await page.setViewportSize(originalViewport);
  await expect(contents).toBeHidden();
  await expect(page.locator("#workspace-tools-dock")).not.toBeVisible();
  await fillSource(page, addProgram(8,9));
  await page.locator("#lesson-complete").check();
  await page.locator(".brand").click();
  await expect(page.locator("#course-progress")).toContainText(
    "1 marked complete",
  );
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await expect(page.locator("#course-contents")).toHaveJSProperty(
    "open",
    false,
  );
  await expect(page.locator("#chapter-2")).toHaveJSProperty("open", false);
  await expect(page.locator(".home-hero-art img")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".home-hero-art img")
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  await page.locator("#course-contents > summary").click();
  await page.locator("#chapter-2 > summary").click();
  await page.locator('.course-module a[href="./lessons/add-subtract/"]').click();
  await expect(page.locator("#source")).toHaveValue(
    addProgram(8,9),
  );
  await expect(page.locator("#lesson-complete")).toBeChecked();
  // Shared canonical register view; retired source/cases remain in technical corpus.
  await canonical(page,"compare-same-bits");
  await openTools(page, "registers");
  await expect(page.locator("#inspect-registers")).toBeVisible();
  await page.goto("/lessons/hello-world/");
  await expect(page.locator("#source")).toHaveValue(/Hello, RISC-V!/);
});

test("prediction accepts the minus sign used in the lesson prose", async ({
  page,
}) => {
  await canonical(page,"shift-and-sign");
  await fillSource(page,program("    li t0, -20\n    li t1, 2\n    sra t2, t0, t1"));
  await runResult(page);await expect(reading(page,"t2","signed")).toHaveText("-5");
  await expect(page.locator("#chapter-live-step")).toContainText("0xfffffffffffffffb");

});

test("fixture controls stay locked while paused and restoring code starts a fresh CPU", async ({
  page,
}) => {
  await canonical(page);
  const starter=await currentSource(page).inputValue();
  await fillSource(page,starter.replace("li t0, 7","li t0, 99"));
  await startChapterActivity(page);await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await page.locator("#restore").click();await expect(badge(page)).toHaveText("Stopped");
  await expect(currentSource(page)).toHaveValue(starter);
  await startChapterActivity(page);await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await expect(reading(page,"t0")).toHaveText("7");
  await activity(page,"exercise");
  await runResult(page);await expect(reading(page,"t2")).toHaveText("15");
  await page.locator("#stop").click();await expect(badge(page)).toHaveText("Stopped");
  await expect(reading(page,"t2")).toHaveText("—");

});

test("complete user write cases retain current output and count, clearing old results on edit", async ({page})=>{
  test.setTimeout(90000);
  await go(page,"ecall-write");
  const starter=await page.locator("#source").inputValue();
  for(const [length,output] of [[3,"Hi\n"],[0,"(empty)"],[1,"H"]]){
    await fillSource(page,starter.replace("li a2,3","li a2,"+length));
    await expect(page.locator("#ecall-write-detail")).toBeHidden();
    await page.locator("#run").click();
    await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
    await expect(page.locator("#ecall-write-saved")).toHaveText("Actual s0 "+length);
    await expect(page.locator("#ecall-write-output")).toHaveText(output);
    await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
    await expect(page.locator("#ecall-write-detail")).toBeHidden();
  }
});

test("compiler warnings and download failures remain visible, tab drafts survive blocked storage", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new Error("blocked");
    };
    Storage.prototype.getItem = function () {
      throw new Error("blocked");
    };
  });
  await openPlaygroundExample(page, "c-return-values");
  const code = "long lesson(long a,long b){long *p=a;return a+b;}";
  await fillSource(page, code);
  const projectId=await page.locator("#project-picker").inputValue();
  await choosePlaygroundExample(page,"add-subtract");
  await openTools(page,"projects");
  await page.locator("#project-picker").selectOption(projectId);
  await expect(page.locator("#source")).toHaveValue(code);
  await page.locator("#run").click();
  await page.locator("#runner-intro [data-continue]").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", {
    timeout: 45000,
  });
  await expect(page.locator("#diagnostic-lines")).toContainText("warning:");
  await page.route("**/course/user.ld", (route) => route.abort());
  await openTools(page,"program");
  if(!await page.locator("#complete-program").evaluate(el=>el.open))await page.locator("#complete-program > summary").click();
  await page.locator("#download-complete").click();
  await expect(page.locator("#run-status")).toContainText("Could not download");
});

test("the bare-metal lesson boots edited assembly and exports the current ELF", async ({
  page,
}) => {
  await page.goto("/lessons/boot-print/");
  const starter=await currentSource(page).inputValue();
  expect(starter).toMatch(/\.option norvc/);
  await expect(page.locator("#project-file-picker option")).toHaveCount(2);
  const edited=starter.replace("Hello, UART!","Edited UART");
  expect(edited).not.toBe(starter);
  await fillSource(page,edited);await expect(page.locator("#download-elf")).toBeDisabled();
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
  await openTools(page,"output");await expect(page.locator("#console")).toContainText("Edited UART");
  await openTools(page,"program");
  const saving=page.waitForEvent("download");await page.locator("#download-elf").click();
  const elf=await readFile(await (await saving).path());
  expect(elf.subarray(0,4)).toEqual(Buffer.from([0x7f,0x45,0x4c,0x46]));
  expect(elf.readBigUInt64LE(24)).toBe(0x80000000n);
  await expect(currentSource(page)).toHaveValue(edited);

});

test("the trip-computer lesson links QEMU instructions, the Pico guide and its UF2", async ({
  page,
}) => {
  await page.goto("/using-the-workbench/#optional-baremetal-readings");
  const transfer=page.locator("#optional-baremetal-readings");
  await expect(transfer).toBeVisible();
  await expect(transfer).toContainText(/QEMU/i);
  await expect(transfer).toContainText(/42/);
  await expect(transfer.locator('a[href$="baremetal-readings.s"]')).toBeVisible();
  await expect(transfer.locator('a[href$="baremetal-readings.ld"]')).toBeVisible();
  await expect(transfer.locator('a[href$=".uf2"]')).toHaveCount(0);
  await page.goto("/pico2/trip-archive.html");
  const saving = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download trip_computer.uf2" }).click();
  const firmware = await saving;
  expect(firmware.suggestedFilename()).toBe("trip_computer.uf2");
  expect(await readFile(await firmware.path())).toEqual(
    await readFile(
      new URL("../../site/pico2/trip_computer.uf2", import.meta.url),
    ),
  );

  await expect(
    page.getByRole("heading", { name: "Test it from a phone" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Download trip.S" }),
  ).toHaveAttribute("download", "");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(
    await page.evaluate(() => document.documentElement.clientWidth),
  );
});

test("the historical Pico 2 trip archive builds a UF2 from edited assembly in the browser", async ({ page }) => {
  await page.goto("/pico2/trip-archive.html");
  const source = page.getByLabel("Trip computer assembly");
  const build = page.getByRole("button", { name: "Build UF2" });
  const output = page.getByRole("link", { name: "Download your UF2" });
  const starter = await source.inputValue();

  await source.fill("not_a_riscv_instruction");
  await build.click();
  await expect(page.locator("#pico-diagnostics")).toContainText(/unrecognized opcode/i);
  await expect(output).toBeHidden();
  await page.getByRole("button", { name: "Restore starter" }).click();
  await expect(source).toHaveValue(starter);

  await source.fill(starter.replace(".word 12, 7, 23", ".word 19, 80, 1, 4"));
  await build.click();
  await expect(output).toBeVisible();
  const saving = page.waitForEvent("download");
  await output.click();
  const file = await saving;
  expect(file.suggestedFilename()).toBe("trip_computer.uf2");
  const bytes = await readFile(await file.path());
  expect(bytes.readUInt32LE(512 + 28)).toBe(0xe48bff5a);
  const readings = Buffer.alloc(16);
  [19, 80, 1, 4].forEach((value, i) => readings.writeUInt32LE(value, i * 4));
  const flash = Buffer.concat(
    Array.from({ length: bytes.length / 512 - 1 }, (_, i) =>
      bytes.subarray((i + 1) * 512 + 32, (i + 1) * 512 + 288),
    ),
  );
  expect(flash.includes(readings)).toBe(true);
  await source.fill(starter);
  await expect(output).toBeHidden();
});

test("home artwork fills the tablet introduction column and moves below contents on phones", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "This test exercises the breakpoint by resizing.");
  await page.goto("/");
  const art = page.locator(".home-hero-art");
  const hero = page.locator(".home-hero");
  const copy = page.locator(".home-hero-copy");
  const contents = page.locator("#course-contents");

  for (const theme of ["light", "dark"]) {
    await setTheme(page, theme);
    for (const width of [1440, 1000, 768, 651, 650, 360, 768]) {
      await page.setViewportSize({ width, height: 1000 });
      if (width > 650) {
        await expect(hero.locator(".home-hero-art")).toBeVisible();
        const [artBox, copyBox] = await Promise.all([art.boundingBox(), copy.boundingBox()]);
        expect(artBox.x).toBeGreaterThanOrEqual(copyBox.x + copyBox.width);
      } else {
        await expect(art).toHaveClass(/after-choices/);
        const [artBox, contentsBox] = await Promise.all([art.boundingBox(), contents.boundingBox()]);
        expect(artBox.y).toBeGreaterThanOrEqual(contentsBox.y + contentsBox.height);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if ([360, 768, 1440].includes(width)) {
        await page.screenshot({ path: `.artifacts/home-art-${width}-${theme}.png`, fullPage: true });
      }
    }
  }
});
