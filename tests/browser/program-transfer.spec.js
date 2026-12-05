// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fillSource, openTools } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const reference = await readFile(new URL("../../content/opening/write-your-own-program-reference.s", import.meta.url), "utf8");
const route = "/lessons/take-program-outside/";
const edited = reference.replace("addi t0, x0, 7", "addi t0, x0, 4").replace("addi t1, x0, 5", "addi t1, x0, 8").replace("addi t3, x0, 9", "addi t3, x0, 3");

async function actions(page) {
  await openTools(page, "projects");
  const menu = page.locator(".project-actions");
  if (!(await menu.evaluate(node=>node.open))) await menu.locator(":scope > summary").click();
}

async function importFile(page, name, buffer) {
  await actions(page);
  const pending = page.waitForEvent("filechooser");
  await page.locator("#import-file").click();
  await (await pending).setFiles({name,mimeType:"text/plain",buffer});
}

async function capture(page, moment, element) {
  for (const width of [360,768,1024,1440]) {
    await page.setViewportSize({width,height:1000});
    for (const theme of ["light","dark"]) {
      // Changing theme through the shared control cannot interact with a modal.
      if (moment==="import") {
        await page.evaluate(theme => {
          const control=document.getElementById("theme");
          control.value=theme;
          control.dispatchEvent(new Event("change"));
        }, theme);
      } else await setTheme(page,theme);
      await page.locator(element).scrollIntoViewIfNeeded();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      expect(await page.locator(element).evaluate(node=>{
        const box=node.getBoundingClientRect();
        return box.left>=0 && box.right<=innerWidth;
      })).toBe(true);
      await page.screenshot({path:`.artifacts/program-transfer-${moment}-${width}-${theme}.png`,fullPage:true});
    }
  }
}

async function pauseProject(page, source, inputs) {
  const lines=source.split("\n");
  const label=lines.findIndex(line=>line.trim().startsWith("inspect_result:"));
  const nextLine=label+(lines[label].trim()==="inspect_result:"?2:1);
  await page.locator(`[data-breakpoint-line="${nextLine}"]`).click();
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect(page.locator("#step-location")).toContainText(`source line ${nextLine}`);
  await expect(page.locator(".cm-execution-line")).toContainText("addi a0, x0, 0");
  await openTools(page,"registers");
  const pin=page.locator('.register-pin[data-register="t3"]');
  if (await pin.getAttribute("aria-pressed")!=="true") await pin.click();
  for (const [name,value] of Object.entries(inputs))
    await expect(page.locator(`#${name}-decimal`)).toHaveText(String(value));
  const pc=(await page.locator("#step-location").textContent()).match(/PC (0x[0-9a-f]+)/i)?.[1];
  expect(pc).toBeTruthy();
  await openTools(page,"program");
  await page.locator("#program-mode").selectOption("instructions");
  const current=page.locator("#machine-listing [aria-current=step]");
  await expect(current).toHaveCount(1);
  expect(BigInt(await current.getAttribute("data-address"))).toBe(BigInt(pc));
  await expect(current.locator(".machine-source-line")).toContainText(String(nextLine));
  await openTools(page,"registers");
  return pc;
}

async function finishProject(page) {
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await openTools(page,"output");
  await expect(page.locator("#console")).toHaveText("No console text from this program.");
}

test("transfer the actual lesson file, observe the project and persist a separate edited copy", async ({ page, context }, info)=>{
  test.setTimeout(180000);
  await page.goto("/lessons/write-your-own-program/");
  await fillSource(page,reference);
  await page.locator("#run").click();
  await expect(page.locator("#instruction-observation")).toContainText("Paused at inspect_result",{timeout:45000});
  await expect(page.locator('[data-instruction-register="t2"]')).toHaveText("21");
  await page.locator("#continue").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download source",exact:true}).click();
  const payload=await readFile(await (await download).path());
  expect(payload.toString()).toBe(reference);
  await page.getByRole("link",{name:/Take your program outside the lesson/}).click();
  const fallback=page.waitForEvent("download");
  await page.getByRole("link",{name:"Download the reference source"}).click();
  expect(await readFile(await (await fallback).path())).toEqual(payload);
  if(info.project.name==="desktop") await capture(page,"targets","#transfer-targets");
  const newTab=context.waitForEvent("page");
  await page.getByRole("link",{name:/Open Playground/}).click();
  const project=await newTab;
  await expect(project.locator("#run")).toBeEnabled();
  const original=await project.locator("#source").inputValue();
  await importFile(project,"sum.s",payload);
  await expect(project.locator("#import-project-kind")).toHaveValue("program");
  await expect(project.locator("#import-preview")).toHaveText(reference);
  if(info.project.name==="desktop") await capture(project,"import","#import-project-dialog");
  await project.locator("#import-project-name").fill("Three-number sum");
  await project.getByRole("button",{name:"Open imported project"}).click();
  await expect(project.locator("#source")).toHaveValue(reference);
  await expect(project.locator("#complete-source")).toHaveText(reference);
  await pauseProject(project,reference,{t0:7,t1:5,t3:9,t2:21});
  if(info.project.name==="desktop") await capture(project,"result","#workbench");
  await finishProject(project);

  await fillSource(project,edited);
  await pauseProject(project,edited,{t0:4,t1:8,t3:3,t2:15});
  await finishProject(project);
  await project.reload();
  await expect(project.locator("#source")).toHaveValue(edited);
  await actions(project);
  const jsonEvent=project.waitForEvent("download");
  await project.locator("#export-project").click();
  const json=await readFile(await (await jsonEvent).path());
  const parsed=JSON.parse(json.toString());
  expect(parsed.kind).toBe("program");
  expect(parsed.source).toBe(edited);
  expect(parsed.inputs).toEqual({});
  expect(parsed.data).toEqual([]);
  await importFile(project,"copy.json",json);
  await project.getByRole("button",{name:"Open imported project"}).click();
  await expect(project.locator("#source")).toHaveValue(edited);
  const options=project.locator("#project-picker option");
  await expect.poll(async()=>(await options.allTextContents()).sort()).toEqual(["Register addition","Three-number sum","Three-number sum (2)"]);
  const ids=await options.evaluateAll(items=>items.map(option=>option.value));
  expect(new Set(ids).size).toBe(3);
  await importFile(project,"bad.json",Buffer.from("{bad"));
  await expect(project.locator("#project-message")).toContainText("not valid project JSON");
  await expect(project.locator("#source")).toHaveValue(edited);
  await importFile(project,"valid.s",payload);
  await project.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(project.locator("#source")).toHaveValue(edited);
  await expect(project.locator("#project-picker option")).toHaveCount(3);
  await fillSource(project,reference);
  await project.locator("#project-picker").selectOption({label:"Three-number sum"});
  await expect(project.locator("#source")).toHaveValue(edited);
  await project.locator("#project-picker").selectOption({label:"Register addition"});
  await expect(project.locator("#source")).toHaveValue(original);
  await project.close();
  await page.locator("#lesson-complete").check();
  await page.reload();
  await expect(page.locator("#lesson-complete")).toBeChecked();
  await page.goto("/lessons/write-your-own-program/");
  await expect(page.locator("#source")).toHaveValue(reference);
});

test("import dismissal restores focus without interrupting a new source edit", async ({page}) => {
  await page.goto("/playground/");
  const original = await page.locator("#source").inputValue();
  const editor = page.locator(".source-code-editor .cm-content");
  const dialog = page.locator("#import-project-dialog");
  const opener = page.locator(".project-actions > summary");
  await importFile(page, "sum.s", Buffer.from(reference));
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", {name: "Cancel"}).click();
  await expect(opener).toBeFocused();
  await expect(page.locator("#source")).toHaveValue(original);

  await importFile(page, "sum.s", Buffer.from(reference));
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();

  await importFile(page, "sum.s", Buffer.from(reference));
  await expect(dialog).toBeVisible();
  // The native close event is queued; emulate the next focus action before
  // that event is delivered, rather than relying on intermittent CI timing.
  const focusAfterClose = await page.evaluate(() => new Promise(resolve => {
    const dialog = document.getElementById("import-project-dialog");
    const editor = document.querySelector(".source-code-editor .cm-content");
    dialog.addEventListener("close", () => resolve(document.activeElement === editor), {once: true});
    dialog.querySelector("[data-close-dialog]").click();
    editor.focus();
  }));
  expect(focusAfterClose).toBe(true);
  await expect(editor).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText(edited);
  await expect(page.locator("#source")).toHaveValue(edited);
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(edited);

  await importFile(page, "sum.s", Buffer.from(reference));
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", {name: "Open imported project"}).click();
  await expect(opener).toBeFocused();
  await expect(page.locator("#source")).toHaveValue(reference);
});

test("a complete project can still be imported and exported with storage blocked",async({page})=>{
  await page.addInitScript(()=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key.includes(":playground:")) throw new DOMException("Blocked","QuotaExceededError");
      return original.call(this,key,value);
    };
  });
  await page.goto("/playground/");
  await importFile(page,"sum.s",Buffer.from(reference));
  await page.locator("#import-project-name").fill("Three-number sum");
  await page.getByRole("button",{name:"Open imported project"}).click();
  await expect(page.locator("#source")).toHaveValue(reference);
  await expect(page.locator("#save-state")).toContainText("tab");
  await actions(page);
  const pending=page.waitForEvent("download");
  await page.locator("#export-project").click();
  const file=await pending;
  expect(JSON.parse(await readFile(await file.path(),"utf8")).source).toBe(reference);
});

test("transfer and independent source execution work from the saved offline release",async({page,context}, info)=>{
  test.skip(info.project.name!=="desktop","One release covers the same portable assets.");
  test.setTimeout(160000);
  const root=path.resolve(".build/site");
  const mime={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
  const server=http.createServer(async(req,res)=>{
    try{
      const pathname=new URL(req.url,"http://local").pathname;
      const file=pathname.endsWith("/")?pathname+"index.html":pathname;
      res.setHeader("Content-Type",mime[path.extname(file)]??"application/octet-stream");
      res.end(await readFile(path.join(root,file)));
    }catch{res.statusCode=404;res.end();}
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  await context.addInitScript(()=>localStorage.setItem("riscv-assembly-lab:runner-intro:1","1"));
  try{
    await page.goto(base+"/");
    await page.locator("#app-status-open").click();
    await page.locator("#download-update").click();
    await expect(page.locator("#version-status")).toContainText("Downloaded and ready",{timeout:110000});
    await context.setOffline(true);
    await page.goto(base+route);
    const downloaded=page.waitForEvent("download");
    await page.getByRole("link",{name:"Download the reference source"}).click();
    const payload=await readFile(await (await downloaded).path());
    expect(payload.toString()).toBe(reference);
    const newTab=context.waitForEvent("page");
    await page.getByRole("link",{name:/Open Playground/}).click();
    const project=await newTab;
    await expect(project.locator("#run")).toBeEnabled();
    await importFile(project,"sum.s",payload);
    await project.getByRole("button",{name:"Open imported project"}).click();
    await pauseProject(project,reference,{t0:7,t1:5,t3:9,t2:21});
    await finishProject(project);
    await project.close();
  }finally{
    await context.setOffline(false);
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
});

test("optional Pico 2 scope is truthful, accessible and fits every review width", async ({page},info)=>{
  test.skip(info.project.name!=="desktop","One responsive pass covers all review sizes.");
  await page.goto(route);
  const disclosure=page.getByText("Optional — meet the physical hardware",{exact:true});
  const hardware=disclosure.locator("..");
  await expect(hardware).toHaveJSProperty("open",false);
  await disclosure.press("Enter");
  await expect(hardware).toHaveJSProperty("open",true);
  await expect(hardware).toContainText("The course does not claim physical board testing. You do not need a board for this chapter.");
  await expect(hardware.getByRole("link", {name:"optional Pico 2 projects in Chapter 13"})).toHaveAttribute("href","../../pico2/");
  await expect(hardware.locator("a[download],a[href$='.uf2']")).toHaveCount(0);
  await capture(page,"hardware-scope",'details.transfer-optional:has(> summary:text-is("Optional — meet the physical hardware"))');
  await disclosure.press("Enter");
  await expect(hardware).toHaveJSProperty("open",false);
});

test("transfer uses compact course navigation and downloads the actual complete source at each viewport",async({page},info)=>{
  test.skip(info.project.name!=="desktop","Explicit viewport matrix");
  for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]]){
    await page.setViewportSize({width,height});
    for(const theme of ["light","dark"]){
      await page.goto("/lessons/meet-the-machine/");
      await setTheme(page,theme);
      await page.evaluate(()=>document.fonts.ready);
      const referenceHeader=await page.locator("body>header").evaluate(node=>node.getBoundingClientRect().height);
      await page.goto(route);
      await setTheme(page,theme);
      await page.evaluate(()=>document.fonts.ready);
      await page.evaluate(()=>window.scrollTo(0,0));
      const geometry=await page.evaluate(()=>{
        const header=document.querySelector("body>header").getBoundingClientRect();
        const link=document.querySelector(".transfer-steps .transfer-action").getBoundingClientRect();
        return {width:innerWidth,height:innerHeight,headerHeight:header.height,action:[link.top,link.bottom],overflow:document.documentElement.scrollWidth-innerWidth};
      });
      expect(geometry.overflow).toBeLessThanOrEqual(0);
      expect(Math.abs(geometry.headerHeight-referenceHeader)).toBeLessThanOrEqual(1);
      await expect(page.getByRole("link",{name:"Return to your program and Download source"})).toBeInViewport();
      await expect(page.locator("#source-editor")).toHaveCount(0);
      await page.screenshot({path:`.artifacts/ch1-transfer-${width}-${theme}-initial.png`});
      const download=page.waitForEvent("download");
      await page.getByRole("link",{name:"Download the reference source",exact:true}).click();
      expect(await readFile(await (await download).path(),"utf8")).toBe(reference);
      await page.screenshot({path:`.artifacts/ch1-transfer-${width}-${theme}-download.png`});
      console.log("TRANSFER_GEOMETRY",JSON.stringify({...geometry,referenceHeader,theme,sourceExact:true}));
    }
  }
});

async function openEditedTransfer(page) {
  await page.goto(route);
  const sourceDownload = page.waitForEvent("download");
  await page.getByRole("link", {name: "Download the reference source"}).click();
  const sourceBytes = await readFile(await (await sourceDownload).path());
  expect(sourceBytes.toString()).toBe(reference);
  await page.goto("/playground/");
  await importFile(page, "sum.s", sourceBytes);
  await page.getByRole("button", {name: "Open imported project"}).click();
  await expect(page.locator("#source")).toHaveValue(reference);
  await fillSource(page, edited);
}

const playgroundSummary = ".phone-observation";
const playgroundResult = "#phone-observation-registers .observation-result > span";
const toolsToggle = "#workspace-tools-toggle";

async function playgroundGeometry(page) {
  return page.evaluate(() => {
    const box = selector => document.querySelector(selector).getBoundingClientRect();
    const editor = box("#source-editor"), toolbar = box(".build-toolbar");
    const summary = box(".phone-observation"), pane = box(".editor-panel");
    const action = document.querySelector(".run-actions .primary");
    const inside = bounds => bounds.left >= -1 && bounds.right <= innerWidth + 1
      && bounds.top >= -1 && bounds.bottom <= innerHeight + 1;
    return {
      action: action.id,
      actionVisible: inside(action.getBoundingClientRect()),
      feedbackVisible: inside(summary),
      editorVisiblePixels: Math.max(0, Math.min(editor.bottom, innerHeight) - Math.max(editor.top, 0)),
      editorHeight: Math.round(editor.height),
      editorHeader: Math.round(box(".editor-panel .panel-heading").height),
      actionGap: toolbar.top - editor.bottom,
      feedbackGap: innerWidth <= 950 ? summary.top - toolbar.bottom : summary.left - pane.right,
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
}

for (const [width, height] of [[360, 800], [768, 1024], [1024, 900], [1440, 1000]]) {
  for (const theme of ["light", "dark"]) {
    test(`Playground reference runs the imported sum at ${width} ${theme}`, async ({page}, info) => {
      test.skip(info.project.name !== "desktop", "Explicit viewport/theme matrix");
      test.setTimeout(90000);
      await page.setViewportSize({width, height});
      await openEditedTransfer(page);
      await setTheme(page, theme);
      const resultLine = edited.split("\n").indexOf("inspect_result:") + 2;
      await page.locator(`[data-breakpoint-line="${resultLine}"]`).click();
      if (await page.locator(toolsToggle).getAttribute("aria-expanded") === "true")
        await page.locator(toolsToggle).click();
      await expect(page.locator("#workspace-tools-dock")).toBeHidden();
      await expect(page.locator(".build-toolbar")).toHaveCount(1);
      await expect(page.locator(".run-actions .primary")).toHaveCount(1);
      await page.locator("#debug").evaluate(node => node.scrollIntoView({block: "nearest"}));
      const checkpoint = `${width}-${theme}`;
      const before = await playgroundGeometry(page);
      await page.screenshot({path: `.artifacts/playground-reference-${checkpoint}-before.png`});
      if (theme === "dark") await page.locator("#debug").press("Enter");
      else await page.locator("#debug").click();
      await expect(page.locator("#state-badge")).toHaveText("Paused", {timeout: 45000});
      await expect(page.locator(playgroundResult)).toHaveText("15");
      await expect(page.locator("#phone-observation-next")).toContainText(/Next: (?:li|addi)\s+a0/);
      await expect(page.locator("#workspace-tools-dock")).toBeHidden();
      await expect(page.locator(".run-actions .primary")).toHaveCount(1);
      await expect.poll(async () => {
        const geometry = await playgroundGeometry(page);
        return geometry.actionVisible && geometry.feedbackVisible && geometry.editorVisiblePixels >= 48;
      }).toBe(true);
      const result = await playgroundGeometry(page);
      expect(before.action).toBe("run");
      expect(result.action).toBe("step");
      for (const geometry of [before, result]) {
        expect(geometry.editorHeight).toBeGreaterThanOrEqual(220);
        expect(geometry.editorHeader).toBeLessThanOrEqual(56);
        expect(geometry.overflow).toBe(0);
        expect(geometry.actionGap).toBeGreaterThanOrEqual(0);
        expect(geometry.actionGap).toBeLessThanOrEqual(16);
        expect(geometry.feedbackGap).toBeGreaterThanOrEqual(0);
        expect(geometry.feedbackGap).toBeLessThanOrEqual(16);
      }
      console.log("PLAYGROUND_REFERENCE", JSON.stringify({checkpoint, before, result}));
      await page.screenshot({path: `.artifacts/playground-reference-${checkpoint}-actual.png`});
      const pcBefore = await page.locator("#phone-observation-next").textContent();
      await page.locator("#step").click();
      await expect(page.locator("#state-badge")).toHaveText("Paused", {timeout: 45000});
      await expect(page.locator("#phone-observation-next")).not.toHaveText(pcBefore);
      await expect(page.locator(playgroundResult)).toHaveText("15");
      await page.locator("#continue").click();
      await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout: 45000});
      await expect(page.locator(playgroundSummary)).toContainText("not exit register values");
    });
  }
}

test("Playground reference labels stale state and exposes current build errors without opening Tools", async ({page}, info) => {
  test.skip(info.project.name !== "desktop", "Same execution and error behavior in the viewport matrix");
  test.setTimeout(120000);
  await openEditedTransfer(page);
  const resultLine = edited.split("\n").indexOf("inspect_result:") + 2;
  await page.locator(`[data-breakpoint-line="${resultLine}"]`).click();
  if (await page.locator(toolsToggle).getAttribute("aria-expanded") === "true")
    await page.locator(toolsToggle).click();
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused", {timeout: 45000});
  await expect(page.locator(playgroundResult)).toHaveText("15");
  await fillSource(page, edited.replace("addi t0, x0, 4", "addi t0, x0, 5"));
  await expect(page.locator("#snapshot-note")).toBeVisible();
  await expect(page.locator("#state-badge")).toHaveText("Stopped", {timeout: 45000});
  await expect(page.locator(playgroundResult)).toHaveText("—");
  await expect(page.locator("#phone-observation-moment")).toHaveText("Source changed. Run again to observe the current program.");
  await page.screenshot({path:".artifacts/playground-correction-stale.png"});
  await fillSource(page, ".invalid_directive\n" + edited);
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Error", {timeout: 45000});
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
  await expect(page.locator(playgroundSummary)).toContainText("No current result");
  await expect(page.locator(playgroundResult)).toHaveText("—");
  await page.screenshot({path:".artifacts/playground-correction-error.png"});
  await page.getByRole("button", {name: "Build and execution messages"}).press("Enter");
  await expect(page.locator("#diagnostic-lines")).toContainText("invalid_directive");
  await expect(page.locator("#tab-diagnostics")).toBeFocused();
  const diagnostic = page.locator(".diagnostic-link").first();
  await expect(diagnostic).toBeVisible();
  await diagnostic.press("Enter");
  await expect(page.locator(".cm-content")).toBeFocused();
  await page.screenshot({path:".artifacts/playground-correction-diagnostic-focus.png"});
  await fillSource(page, edited);
  if(await page.locator(toolsToggle).getAttribute("aria-expanded")==="true") await page.locator(toolsToggle).click();
  await page.locator("#run").click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
  await actions(page);
  const file = page.waitForEvent("download");
  await page.locator("#export-project").click();
  const exported = JSON.parse(await readFile(await (await file).path(), "utf8"));
  expect(exported.kind).toBe("program");
  expect(exported.source).toBe(edited);
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(edited);
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
});

test.describe("Playground preparation cancellation", () => {
  // Route the real assembler download through Playwright, outside offline-cache handling.
  test.use({serviceWorkers: "block"});
  test("Playground reference cancels preparation and previews only current complete-program stdout", async ({page, context}, info) => {
    test.skip(info.project.name !== "desktop", "The same cancellation path serves both layouts");
    test.setTimeout(90000);
    await page.addInitScript(() => { window.SharedWorker = undefined; });
    const request = Promise.withResolvers(), release = Promise.withResolvers();
    await context.route("**/as-new.wasm", async route => {
      request.resolve();
      await release.promise;
      await route.continue().catch(() => {});
    });
    await page.goto("/playground/");
    const hello = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
    await importFile(page, "hello.s", Buffer.from(hello));
    await page.getByRole("button", {name: "Open imported project"}).click();
    if (await page.locator(toolsToggle).getAttribute("aria-expanded") === "true")
      await page.locator(toolsToggle).click();
    await page.locator("#run").click();
    try {
      await request.promise;
      await page.locator("#stop").click();
      await expect(page.locator("#state-badge")).toHaveText("Stopped");
      await expect(page.locator("#playground-output-preview")).toBeHidden();
      await expect(page.locator("#source")).toHaveValue(hello);
    } finally {
      release.resolve();
    }
    await page.locator("#run").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout: 45000});
    await expect(page.locator("#playground-output-preview")).toHaveJSProperty("textContent", "Hello, RISC-V!\n");
    await expect(page.locator("#workspace-tools-dock")).toBeHidden();
    await fillSource(page, hello.replace("Hello, RISC-V!", "New playground output"));
    await expect(page.locator("#playground-output-preview")).toBeHidden();
    // Hold the actual next worker script request to distinguish the previous
    // Finished from this newly submitted run, even on a slow network.
    const workerRequested = Promise.withResolvers(), workerRelease = Promise.withResolvers();
    await context.route("**/course/worker.js", async route => {
      workerRequested.resolve();
      await workerRelease.promise;
      await route.continue().catch(() => {});
    });
    try {
      await page.locator("#run").click();
      await workerRequested.promise;
      await expect(page.locator("#state-badge")).toHaveText("Starting");
      await expect(page.locator("#playground-output-preview")).toBeHidden();
    } finally {
      workerRelease.resolve();
    }
    await expect(page.locator("#state-badge")).toHaveText("Finished", {timeout: 45000});
    await expect(page.locator("#playground-output-preview")).toHaveJSProperty("textContent", "New playground output\n");
    await expect(page.locator("#playground-output-preview")).toBeVisible();
  });
});


// The scope follows the complete project, not the shared workbench or the
// entire standalone route. A genuine distant jump must scroll the editor
// only on the second Step, when the first paused result is already visible.
test("complete Playground stepping preserves outer scroll and scope across project switches",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto("/playground/");
  await expect(page.locator("#workbench")).not.toHaveClass(/playground-reference/);
  const source=".option norvc\n.text\n.globl _start\n_start:\n    j last\n"+"    addi t0,t0,1\n".repeat(70)+"last:\n    addi t1,t1,1\n    li a0,0\n    li a7,2\n    ecall\n";
  await importFile(page,"distant.s",Buffer.from(source));
  await page.locator("#import-project-name").fill("Distant source");
  await page.getByRole("button",{name:"Open imported project"}).click();
  await expect(page.locator("#workbench")).toHaveClass(/playground-reference/);
  if(await page.locator(toolsToggle).getAttribute("aria-expanded")==="true") await page.locator(toolsToggle).click();
  await page.locator("#step").click();
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect.poll(async()=>{
    const geometry=await playgroundGeometry(page);
    return geometry.actionVisible&&geometry.feedbackVisible;
  }).toBe(true);
  const initial=await page.evaluate(()=>scrollY);
  await page.locator("#step").press("Enter");
  await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});
  await expect.poll(()=>page.locator(".cm-scroller").evaluate(el=>el.scrollTop)).toBeGreaterThan(100);
  await expect(page.locator("#step-location")).toContainText("source line 77");
  expect(await page.evaluate(()=>scrollY)).toBe(initial);
  await expect(page.locator("#step")).toBeFocused();
  await expect(page.locator("#workspace-tools-dock")).toBeHidden();
  console.log("PLAYGROUND_DISTANT",JSON.stringify({project:info.project.name,outerBefore:initial,outerAfter:await page.evaluate(()=>scrollY),editorScroll:await page.locator(".cm-scroller").evaluate(el=>el.scrollTop)}));
  await page.screenshot({path:".artifacts/playground-distant-"+info.project.name+".png"});
  await page.locator("#step").press("Enter");
  await expect(page.locator("#phone-observation-next")).toContainText(/Next: (?:li|addi)/);
  await expect(page.locator("#step")).toBeFocused();
  expect(await page.evaluate(()=>scrollY)).toBe(initial);
  await page.locator("#stop").click();
  await expect(page.locator("#phone-observation-moment")).toContainText("Run stopped");
  await actions(page);
  await page.locator("#project-picker").selectOption({label:"Register addition"});
  await expect(page.locator("#workbench")).not.toHaveClass(/playground-reference/);
  await expect(page.locator("#state-badge")).toBeVisible();
  await actions(page);
  await page.locator("#project-picker").selectOption({label:"Distant source"});
  await expect(page.locator("#workbench")).toHaveClass(/playground-reference/);
  await expect(page.locator("#source")).toHaveValue(source);
  await expect(page.locator(".build-toolbar")).toHaveCount(1);
  await expect(page.locator(".run-actions .primary")).toHaveCount(1);
});

test("imported complete sum can build the same edited source for Pico 2",async({page})=>{
  await page.goto("/playground/");
  const build=page.locator("#pico-companion-build"),uf2=page.locator("#pico-companion-download");
  await expect(build).toBeHidden(); // default fragment is not a complete program
  await importFile(page,"sum.s",Buffer.from(reference));
  await page.getByRole("button",{name:"Open imported project"}).click();
  await expect(build).toBeEnabled();
  await fillSource(page,edited);
  await build.click();await expect(uf2).toBeVisible({timeout:35000});
  await fillSource(page,edited.replace("addi t0, x0, 4","addi t0, x0, 5"));
  await expect(uf2).toBeHidden();
});
