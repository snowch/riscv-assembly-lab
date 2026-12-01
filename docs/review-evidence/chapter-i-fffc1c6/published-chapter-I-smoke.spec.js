// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource, openTools } from "./editor-helpers.js";

const publishedBase = process.env.CHAPTER_SMOKE_BASE;
const mergedCommit = "fffc1c617f7de00968538db6e8e81111dfeb3fe3";
const releaseURL = new URL("release.json", publishedBase).href;
test.beforeEach(async ({request}) => {
  const response = await request.get(releaseURL, {headers: {"Cache-Control": "no-cache"}});
  expect(response.ok()).toBeTruthy();
  const release = await response.json();
  expect(release.commit).toBe(mergedCommit);
  console.log("CHAPTER_I_RELEASE", JSON.stringify({commit: release.commit, id: release.id, files: release.files.length}));
});

const routeIds = ["hello-world", "meet-the-machine", "source-to-machine",
  "program-structure", "add-inside-processor", "focus-on-instructions",
  "write-your-own-program", "take-program-outside","read-bits"];
const reference = await readFile(new URL("../../content/opening/write-your-own-program-reference.s", import.meta.url), "utf8");
const source = page => page.locator("#source");
const badge = page => page.locator("#state-badge");
const register = (page,name) => page.locator(`[data-instruction-register="${name}"]`);
const finished = page => expect(badge(page)).toHaveText("Finished", {timeout:45000});
const stepInstruction = async (page, field, value) => {
  await page.locator("#step").click();
  await expect(field).toHaveText(String(value));
};
const openResult = async (page, value) => {
  if (!(await page.locator("#run").isVisible())) await openTools(page,"debugger");
  await page.locator("#run").click();
  await expect(page.locator("#instruction-observation")).toContainText("Paused at inspect_result", {timeout:45000});
  await expect(register(page,"t2")).toHaveText(String(value));
  await expect(page.locator(".cm-execution-line")).toContainText("addi a0, x0, 0");
  return await register(page,"pc").textContent();
};
async function continueToEnd(page) {
  await page.locator("#continue").click();
  await finished(page);
}
async function loadNext(page, index) {
  await page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
  await expect(page).toHaveURL(new RegExp(`/lessons/${routeIds[index]}/$`));
}
async function observeProject(page, code, values) {
  const lines=code.split("\n");
  const label=lines.findIndex(text=>text.trim().startsWith("inspect_result:"));
  const line=label+(lines[label].trim()==="inspect_result:"?2:1);
  await page.locator(`[data-breakpoint-line="${line}"]`).click();
  await page.locator("#debug").click();
  await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await expect(page.locator("#step-location")).toContainText(`source line ${line}`);
  await openTools(page,"registers");
  const pin=page.locator('.register-pin[data-register="t3"]');
  if (await pin.getAttribute("aria-pressed")!=="true") await pin.click();
  for(const [name,value] of Object.entries(values)){
    await expect(page.locator(`#${name}-decimal`)).toHaveText(String(value));
  }
  const pc=(await page.locator("#step-location").textContent()).match(/PC (0x[0-9a-f]+)/i)?.[1];
  expect(pc).toBeTruthy();
  await openTools(page,"program");
  await page.locator("#program-mode").selectOption("instructions");
  const current=page.locator("#machine-listing [aria-current=step]");
  await expect(current).toHaveCount(1);
  expect(BigInt(await current.getAttribute("data-address"))).toBe(BigInt(pc));
  await expect(current.locator(".machine-source-line")).toContainText(String(line));
  await openTools(page,"registers");
  return pc;
}
test.use({ storageState: { cookies:[], origins:[] } });

test("first-time Chapter I journey runs complete programs, repairs source and transfers its own actual file",async({page,context},info)=>{
  test.setTimeout(330000);
  const capture=async(name,where=page)=>{
    const geometry = await where.evaluate(() => {
      const rect = selector => {
        const element = document.querySelector(selector);
        if (!element?.getClientRects().length) return null;
        const {top, bottom, width, height} = element.getBoundingClientRect();
        return {top: Math.round(top + scrollY), bottom: Math.round(bottom + scrollY),
          width: Math.round(width), height: Math.round(height)};
      };
      const toolbar = rect(".build-toolbar");
      const editor = rect("#source-editor");
      return {width: innerWidth, height: innerHeight, overflow: document.documentElement.scrollWidth - innerWidth,
        toolbar, editor, actionEditorGap: toolbar && editor
          ? Math.max(toolbar.top - editor.bottom, editor.top - toolbar.bottom, 0) : null};
    });
    expect(geometry.overflow).toBeLessThanOrEqual(0);
    console.log("CHAPTER_I_VIEW", JSON.stringify({project: info.project.name, checkpoint: name, ...geometry}));
    await where.screenshot({path:`.artifacts/published-chapter-I-${info.project.name}-${name}.png`,fullPage:true});
  };
  let transfer, originalPC, alternatePC;
  const alternate = reference.replace("addi t0, x0, 7","li t4, 7\n    mv t0, t4").replace("inspect_result:\n    addi","inspect_result: addi");
  await test.step("1.1 actual output and editable complete source",async()=>{
    await page.goto(publishedBase);
    await expect(page.locator("#course-progress")).toContainText("0 marked complete");
    await page.getByRole("link",{name:/Start the course/}).click();
    await expect(page).toHaveURL(/\/lessons\/hello-world\/$/);
    await expect(page.locator("#run")).toBeEnabled();
    await expect(source(page)).toHaveValue(/Hello, RISC-V!/);
    const starter=await source(page).inputValue();
    for(const message of ["Hello, RISC-V!","Hello, assembly!","Assembly works!"]){
      if(message!=="Hello, RISC-V!") await fillSource(page,starter.replace("Hello, RISC-V!",message));
      await page.locator("#run").click();
      await finished(page);
      await expect(page.getByLabel("Program output",{exact:true})).toHaveJSProperty("textContent",message+"\n");
    }
    await expect(page.locator("#opening-check-status")).toContainText("Practical check complete");
    await capture("1.1-output");
    const correct = await source(page).inputValue();
    await fillSource(page, ".invalid_directive\n" + correct);
    await page.locator("#run").click();
    await expect(badge(page)).toHaveText("Error", {timeout:60000});
    await expect(page.locator("#diagnostic-lines")).toContainText(/hello\.s:1:.*invalid_directive/i);
    await capture("1.1-genuine-error");
    await fillSource(page, correct);
    await page.locator("#run").click();
    await finished(page);
    await expect(page.getByLabel("Program output",{exact:true})).toHaveJSProperty("textContent","Assembly works!\n");
  });
  await test.step("1.2 actual instruction addresses and register states",async()=>{
    await loadNext(page,1);
    await page.locator("#step").click();
    // The first general workbench use introduces local execution, if not yet seen.
    const intro=page.locator("#runner-intro");
    await expect.poll(async()=>await intro.isVisible() || (await page.locator("#step").textContent())==="Step instruction",{timeout:45000}).toBe(true);
    if(await intro.isVisible()) await intro.getByRole("button",{name:"Continue run"}).click();
    await expect(page.locator("#step")).toHaveText("Step instruction",{timeout:45000});
    const field=name=>page.locator(`[data-machine="${name}"]`);
    const entry=BigInt(await field("pc").textContent());
    for(const [i,[name,value]] of [["t0",3],["t1",4],["t2",7]].entries()){
      await stepInstruction(page,field(name),value);
      await expect(field("pc")).toHaveText("0x"+(entry+4n*BigInt(i+1)).toString(16).padStart(16,"0"));
    }
    await capture("1.2-registers");
    await continueToEnd(page);
    await page.locator("#lesson-complete").check();
  });
  await test.step("1.3 source, linked bytes, object and executable",async()=>{
    await loadNext(page,2);
    await page.locator("#step").click();
    await expect(page.locator("#step")).toHaveText("Step instruction",{timeout:45000});
    await expect(page.locator('.instruction-source-group[data-source-line="5"] .instruction-bytes')).toHaveText(["b7 12 00 00","9b 82 12 00"]);
    await expect(page.locator("#instruction-object")).toHaveText(/^[1-9][0-9]* bytes$/);
    await expect(page.locator("#instruction-elf")).toContainText("ELF64 · RISC-V");
    for(const [name,value] of [["t0",4096],["t0",4097],["t1",4097],["t2",4098]])await stepInstruction(page,register(page,name),value);
    await capture("1.3-linked-instructions");
    await continueToEnd(page);
    await page.locator("#lesson-complete").check();
  });
  await test.step("1.4 write arguments, output and exit",async()=>{
    await loadNext(page,3);
    await page.locator("#debug").click();
    const field=name=>page.locator("#program-"+name);
    await expect(field("observation")).toHaveText("Paused before write.",{timeout:45000});
    await expect(field("a0")).toHaveText("1");
    await expect(field("a7")).toHaveText("16");
    await expect(field("a2")).toHaveText("15");
    await expect(field("a1")).toHaveText(await field("message-address").textContent());
    await page.locator("#step").click();
    await expect(field("observation")).toHaveText("Observed return to user code after write.",{timeout:45000});
    expect(await field("observed-output").textContent()).toBe("Hello, RISC-V!\n");
    await capture("1.4-write-return");
    await page.locator("#continue").click();
    await expect(field("observation")).toHaveText("Paused before exit.",{timeout:45000});
    await expect(field("a7")).toHaveText("2");
    await continueToEnd(page);
    await page.locator("#lesson-complete").check();
  });
  await test.step("1.5 model is separate from actual ADD",async()=>{
    await loadNext(page,4);
    const field=name=>page.locator("#add-"+name);
    await page.locator("#debug").click();
    await expect(field("observation")).toContainText("Paused before ADD",{timeout:45000});
    const pc=await field("current-pc").textContent();
    await expect(field("before-t0")).toHaveText("7");
    await expect(field("before-t1")).toHaveText("5");
    for(let i=0;i<3;i++)await field("model-next").press("Enter");
    await expect(field("model-rd")).toHaveText("12 (model)");
    await expect(field("current-pc")).toHaveText(pc);
    await expect(field("after-t2")).toHaveText("—");
    await page.locator("#step").click();
    await expect(field("after-t2")).toHaveText("12");
    await capture("1.5-actual-and-model");
    await continueToEnd(page);
    await page.locator("#lesson-complete").check();
  });
  await test.step("1.6 same complete source during folding and stepping",async()=>{
    await loadNext(page,5);
    await expect(page.locator("#step")).toBeEnabled();
    await expect(source(page)).toHaveValue(/li t0, 4097/);
    const full=await source(page).inputValue();
    await expect(page.locator(".source-fold-placeholder")).toHaveCount(0);
    await page.locator("#focus-source").press("Enter");
    await expect(page.locator(".source-fold-placeholder")).toHaveCount(2);
    await expect(source(page)).toHaveValue(full);
    await page.locator("#step").click();
    await expect(page.locator("#step")).toHaveText("Step instruction",{timeout:45000});
    await stepInstruction(page,register(page,"t0"),4096);
    const pc=await register(page,"pc").textContent();
    // Individual fold controls are in Tools; use the real visible keyboard target.
    await openTools(page,"setup");
    await expect(page.locator("#fold-entry")).toBeVisible();
    await page.locator("#fold-entry").press("Space");
    await page.getByRole("button",{name:"Tools",exact:true}).click();
    await expect(register(page,"pc")).toHaveText(pc);
    await expect(source(page)).toHaveValue(full);
    for(const [name,value] of [["t0",4097],["t1",5],["t2",4102]])await stepInstruction(page,register(page,name),value);
    await capture("1.6-folded-observation");
    await continueToEnd(page);
    await page.locator("#lesson-complete").check();
  });
  await test.step("1.7 write, test fresh values, repair planted error, export own source",async()=>{
    await loadNext(page,6);
    await expect(page.locator(".cm-content")).toBeVisible();
    await expect(source(page)).toHaveValue("");
    await fillSource(page,reference);
    originalPC=await openResult(page,21);
    await continueToEnd(page);
    const variant=reference.replace("addi t0, x0, 7","addi t0, x0, 1").replace("addi t1, x0, 5","addi t1, x0, 2").replace("addi t3, x0, 9","addi t3, x0, 4");
    await fillSource(page,variant);
    await openResult(page,7);
    await continueToEnd(page);
    await fillSource(page,reference);
    await page.getByRole("button",{name:"Open the broken sum draft"}).click();
    await page.locator("#step").click();
    await expect(page.locator("#step")).toHaveText("Step instruction",{timeout:45000});
    for(let i=0;i<4;i++)await page.locator("#step").click();
    await expect(register(page,"t2")).toHaveText("12");
    await expect(page.locator(".cm-execution-line")).toContainText("add t2, t0, t3");
    await stepInstruction(page,register(page,"t2"),16);
    await capture("1.7-broken-sum");
    await continueToEnd(page);
    const editor=page.locator(".cm-content");
    await editor.press("Control+Home");
    for(let line=1;line<9;line++)await editor.press("ArrowDown");
    await editor.press("End");
    for(let i=0;i<4;i++)await editor.press("ArrowLeft");
    await editor.press("Shift+ArrowLeft");
    await page.keyboard.insertText("2");
    await expect(source(page)).toHaveValue(reference);
    await openResult(page,21);
    await capture("1.7-repaired-sum");
    await continueToEnd(page);
    await page.getByRole("button",{name:"Return to your program"}).click();
    await expect(source(page)).toHaveValue(reference);
    // A valid different program has one extra emitted instruction; use a label on the same line as the first exit instruction.
    await fillSource(page,alternate);
    alternatePC=await openResult(page,21);
    expect(BigInt(alternatePC)).toBe(BigInt(originalPC)+4n);
    await capture("1.7-alternative-result");
    await continueToEnd(page);
    await page.locator("#lesson-complete").check();
    const downloaded=page.waitForEvent("download");
    await page.getByRole("button",{name:"Download source",exact:true}).click();
    transfer=await (await downloaded).path();
    expect(await readFile(transfer,"utf8")).toBe(alternate);
  });
  await test.step("1.8 import actual exported file, inspect, edit and reopen",async()=>{
    await loadNext(page,7);
    const hardware=page.getByText("Optional — meet the physical hardware",{exact:true});
    await hardware.press("Enter");
    await expect(page.getByText("The optional Pico 2 firmware example is not yet build-qualified. You do not need a board for this chapter.",{exact:false})).toBeVisible();
    await capture("1.8-hardware-scope");
    await hardware.press("Enter");
    const pending=context.waitForEvent("page");
    await page.getByRole("link",{name:/Open Playground/}).click();
    const project=await pending;
    await openTools(project,"projects");
    if (!(await project.locator(".project-actions").evaluate(node=>node.open))) await project.locator(".project-actions > summary").click();
    const chooser=project.waitForEvent("filechooser");
    await project.locator("#import-file").click();
    await (await chooser).setFiles({name:"sum.s",mimeType:"text/plain",buffer:await readFile(transfer)});
    await expect(project.locator("#import-project-kind")).toHaveValue("program");
    await expect(project.locator("#import-preview")).toHaveText(alternate);
    await project.locator("#import-project-name").fill("Three-number sum");
    await project.getByRole("button",{name:"Open imported project"}).click();
    await expect(source(project)).toHaveValue(alternate);
    expect(BigInt(await observeProject(project,alternate,{t0:7,t1:5,t3:9,t2:21}))).toBe(BigInt(alternatePC));
    await continueToEnd(project);
    const edited=alternate.replace("li t4, 7","li t4, 4").replace("addi t1, x0, 5","addi t1, x0, 8").replace("addi t3, x0, 9","addi t3, x0, 3");
    await fillSource(project,edited);
    expect(BigInt(await observeProject(project,edited,{t0:4,t1:8,t3:3,t2:15}))).toBe(BigInt(alternatePC));
    await capture("1.8-imported-result",project);
    await continueToEnd(project);
    await openTools(project,"projects");
    await project.locator("#project-picker").selectOption({label:"Register addition"});
    await project.locator("#project-picker").selectOption({label:"Three-number sum"});
    await expect(source(project)).toHaveValue(edited);
    await project.close();
    await page.locator("#lesson-complete").check();
    await loadNext(page,8);
  });
});


test("published saved release runs edited Hello and the independent sum with the browser offline", async ({page,context}, info) => {
  test.skip(info.project.name !== "desktop", "Both layouts use the same release assets.");
  test.setTimeout(240000);
  await page.goto(publishedBase);
  await page.locator("#app-status-open").click();
  await page.locator("#download-update").click();
  await expect(page.locator("#version-status")).toContainText("Downloaded and ready", {timeout:160000});
  await context.setOffline(true);
  try {
    await page.goto(new URL("lessons/hello-world/",publishedBase).href);
    const hello = await source(page).inputValue();
    await fillSource(page,hello.replace("Hello, RISC-V!","Chapter I offline check"));
    await page.getByRole("button",{name:"Build & Run",exact:true}).click();
    await finished(page);
    await expect(page.getByLabel("Program output",{exact:true})).toHaveJSProperty("textContent","Chapter I offline check\n");
    await page.screenshot({path:".artifacts/published-chapter-I-offline-hello.png",fullPage:true});
    await page.goto(new URL("lessons/write-your-own-program/",publishedBase).href);
    await expect(source(page)).toHaveValue("");
    await fillSource(page,reference);
    const click = page.locator("#run").click();
    await click;
    const intro = page.locator("#runner-intro");
    await expect.poll(async()=>await intro.isVisible() || (await badge(page).textContent())==="Paused",{timeout:45000}).toBe(true);
    if(await intro.isVisible()) await intro.getByRole("button",{name:"Continue run"}).click();
    await expect(page.locator("#instruction-observation")).toContainText("Paused at inspect_result",{timeout:45000});
    await expect(register(page,"t2")).toHaveText("21");
    await page.screenshot({path:".artifacts/published-chapter-I-offline-sum.png",fullPage:true});
    await continueToEnd(page);
  } finally {
    await context.setOffline(false);
  }
});
