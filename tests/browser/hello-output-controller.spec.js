// Copyright © 2026 Christopher Snow
// Exercise the actual common output route and the unchanged legacy controller.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const messageSource = msg => starter.replace("Hello, RISC-V!", msg);
const target = messageSource("Assembly works!");
const fixtureRoute = "/lessons/hello-world/";
const status = page => page.locator("#opening-check-status");
const badge = page => page.locator("#state-badge");
const output = page => page.locator("#console");
const draftKey = "riscv-assembly-lab:hello-source:v1";
const completionKey = "riscv-assembly-lab:complete:v1";
test.use({storageState:{cookies:[],origins:[]},serviceWorkers:"block"});

// Serve the unchanged legacy template only for the explicit legacy test URL.
// Both pages still use their real controllers, worker and persistent storage.
const legacyRoute = "/lessons/hello-world/?legacy-test=1";
async function legacyFixture(page) {
  const html = await readFile(new URL("../../content/opening/hello-world.html", import.meta.url), "utf8");
  await page.route("**/lessons/hello-world/?legacy-test=1", route => route.fulfill({contentType:"text/html", body:html}));
}

async function run(page, stdout) {
  await page.getByRole("button",{name:"Build & Run",exact:true}).click();
  await expect(page.locator("#runner-intro")).toBeHidden();
  await expect(badge(page)).toHaveText("Finished",{timeout:60000});
  await expect(output(page)).toHaveJSProperty("textContent",stdout);
}
async function completion(page) {
  return page.evaluate(key=>JSON.parse(localStorage.getItem(key)||"[]"),completionKey);
}
async function stored(page,key) { return page.evaluate(key=>localStorage.getItem(key),key); }
async function holdPreparation(page) {
  await page.addInitScript(()=>{window.SharedWorker=undefined;});
  const requested=Promise.withResolvers(), release=Promise.withResolvers();
  await page.route("**/as-new.wasm",async route=>{
    requested.resolve();
    await release.promise;
    await route.continue().catch(()=>{});
  });
  return {requested:requested.promise,release:release.resolve};
}

test("common output-only configuration runs the exact complete source, automatically completes only on fresh finished stdout",async({page})=>{
  test.setTimeout(120000);
  await page.goto(fixtureRoute);
  await expect(page.locator("#run")).toBeEnabled();
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(status(page)).toBeEmpty();
  await expect(page.locator("#debug")).toBeDisabled();
  await expect(page.locator("#step")).toBeDisabled();
  await run(page,"Hello, RISC-V!\n");
  await expect(status(page)).toBeEmpty();
  await fillSource(page,messageSource("Different")+"\n# Assembly works!\n");
  await run(page,"Different\n");
  expect(await completion(page)).not.toContain("hello-world");
  await fillSource(page,".invalid_directive\n"+target);
  await page.locator("#run").click();
  await expect(badge(page)).toHaveText("Error",{timeout:60000});
  await expect(page.locator("#diagnostic-lines")).toContainText(/hello\.s:1:.*invalid_directive/i);
  await expect(status(page)).toBeEmpty();
  await expect(output(page)).not.toHaveJSProperty("textContent","Assembly works!\n");
  await fillSource(page,target);
  await expect(page.locator("#complete-source")).toHaveText(target);
  await run(page,"Assembly works!\n");
  await expect(status(page)).toContainText("Practical check complete");
  expect(await completion(page)).toContain("hello-world");
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(target);
  await expect(status(page)).toHaveText("Previously completed · saved in this browser");
  await expect(output(page)).not.toHaveJSProperty("textContent","Assembly works!\n");
});

test("common output preparation edit retains newer draft and stale genuine result without completion",async({page})=>{
  test.setTimeout(120000);
  const gate=await holdPreparation(page);
  await page.goto(fixtureRoute);
  await expect(page.locator("#run")).toBeEnabled();
  const newer=messageSource("Newer draft");
  await fillSource(page,target);
  await page.locator("#run").click();
  try {
    await gate.requested;
    await expect(page.locator("#run-status")).toHaveText("Preparing to build and run…");
    await fillSource(page,newer);
  } finally { gate.release(); }
  await expect(badge(page)).toHaveText("Finished",{timeout:60000});
  await expect(output(page)).toHaveJSProperty("textContent","Assembly works!\n");
  await expect(page.locator("#snapshot-note")).toBeVisible();
  await expect(status(page)).toBeEmpty();
  expect(await completion(page)).not.toContain("hello-world");
  expect(await stored(page,draftKey)).toBe(newer);
  const record=await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
  await page.reload();
  await expect(page.locator("#source")).toHaveValue(newer);
  await page.evaluate(value=>window.riscvWorkbench.restoreReading(value),record);
  await expect(badge(page)).toHaveText("Earlier result");
  await expect(output(page)).toHaveJSProperty("textContent","Assembly works!\n");
  await expect(page.locator("#snapshot-note")).toBeVisible();
  await expect(status(page)).toBeEmpty();
  expect(await completion(page)).not.toContain("hello-world");
  await run(page,"Newer draft\n");
  await expect(page.locator("#snapshot-note")).toBeHidden();
  await expect(status(page)).toBeEmpty();
});

test("common output preparation stop retires the cancelled session and prevents late completion",async({page})=>{
  test.setTimeout(120000);
  const gate=await holdPreparation(page);
  const executions=[];
  page.on("worker",worker=>{if(new URL(worker.url()).pathname.endsWith("/course/worker.js"))executions.push(worker);});
  await page.goto(fixtureRoute);
  await expect(page.locator("#run")).toBeEnabled();
  await fillSource(page,target);
  await page.locator("#run").click();
  try {
    await gate.requested;
    await expect(page.locator("#run-status")).toHaveText("Preparing to build and run…");
    await page.locator("#stop").click();
    await expect(page.locator("#runner-summary")).toHaveText("Stopped");
  } finally { gate.release(); }
  await expect(badge(page)).toHaveText("Stopped");
  await expect(output(page)).not.toContainText("Assembly works!");
  await expect(status(page)).toBeEmpty();
  expect(await stored(page,draftKey)).toBe(target);
  await run(page,"Assembly works!\n");
  await expect(status(page)).toContainText("Practical check complete");
  expect(executions).toHaveLength(1);
});

test("old real Hello reading snapshot restores earlier output, latest draft and undo without a new completion",async({page})=>{
  test.setTimeout(120000);
  await legacyFixture(page);
  await page.goto(legacyRoute);
  await expect(page.locator("#source")).toHaveValue(starter);
  await fillSource(page,messageSource("Earlier output"));
  await run(page,"Earlier output\n");
  const newer=messageSource("Newer saved draft");
  await fillSource(page,newer);
  await page.getByRole("button",{name:"Restore starter",exact:true}).click();
  await expect(page.locator("#source")).toHaveValue(starter);
  const old=await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
  expect(old.source).toBe(starter);
  expect(old.undoRestore).toBe(newer);
  expect(old.output).toBe("Earlier output\n");
  await page.goto(fixtureRoute);
  await expect(page.locator("#run")).toBeEnabled();
  // Pass the actual former controller's record through the same restore API
  // used by app restart. Full old-to-new release migration needs the real route.
  await page.evaluate(value=>window.riscvWorkbench.restoreReading(value),old);
  await expect(badge(page)).toHaveText("Earlier result");
  await expect(output(page)).toHaveJSProperty("textContent","Earlier output\n");
  await expect(page.locator("#source")).toHaveValue(starter);
  await expect(status(page)).toBeEmpty();
  await page.getByRole("button",{name:"Undo restore",exact:true}).click();
  await expect(page.locator("#source")).toHaveValue(newer);
  await run(page,"Newer saved draft\n");
  await expect(status(page)).toBeEmpty();
  await page.getByRole("button",{name:"Restore starter",exact:true}).click();
  const common=await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
  expect(common.source).toBe(starter);
  expect(common.undoRestore).toBe(newer);
  expect(common.output).toBe("Newer saved draft\n");
  expect(common.state).toBe("Finished");
  // A saved old release can still read the output-only snapshot shape.
  await legacyFixture(page);
  await page.goto(legacyRoute);
  await expect(page.locator("#source")).toHaveValue(starter);
  await page.evaluate(value=>window.riscvWorkbench.restoreReading(value),common);
  await expect(output(page)).toHaveJSProperty("textContent","Newer saved draft\n");
  await expect(status(page)).toBeEmpty();
  await page.getByRole("button",{name:"Undo restore",exact:true}).click();
  await expect(page.locator("#source")).toHaveValue(newer);
});

test("common output runtime acquisition failure preserves edit made during preparation",async({page})=>{
  test.setTimeout(120000);
  await page.addInitScript(()=>{window.SharedWorker=undefined;});
  const requested=Promise.withResolvers(), release=Promise.withResolvers();
  await page.route("**/as-new.wasm",async route=>{
    requested.resolve();await release.promise;await route.abort().catch(()=>{});
  });
  await page.goto(fixtureRoute);
  await expect(page.locator("#run")).toBeEnabled();
  await fillSource(page,target);
  await page.locator("#run").click();
  const newer=messageSource("Keep my latest edit");
  try {
    await requested.promise;
    await fillSource(page,newer);
  } finally {release.resolve();}
  await expect(page.locator("#runtime-recovery-dialog")).toBeVisible({timeout:60000});
  await expect(page.locator("#source")).toHaveValue(newer);
  expect(await stored(page,draftKey)).toBe(newer);
  await expect(status(page)).toBeEmpty();
  await expect(output(page)).not.toHaveJSProperty("textContent","Assembly works!\n");
  await page.keyboard.press("Escape");
  await expect(page.locator("#runtime-recovery-dialog")).toBeHidden();
  await page.unroute("**/as-new.wasm");
  await run(page,"Keep my latest edit\n");
});

test("printing target text without normal termination does not complete the practical check",async({page})=>{
  test.setTimeout(120000);
  await page.goto(fixtureRoute);
  await expect(page.locator("#run")).toBeEnabled();
  // Keep the actual write but deliberately loop before exit. Stop the real
  // session after the observed stdout, not at a simulated completion event.
  const nonterminating=target.replace("    # exit(0)","keep_running:\n    j keep_running\n\n    # exit(0)");
  expect(nonterminating).not.toBe(target);
  await fillSource(page,nonterminating);
  await page.locator("#run").click();
  await expect(output(page)).toHaveJSProperty("textContent","Assembly works!\n",{timeout:60000});
  await expect(status(page)).toBeEmpty();
  expect(await completion(page)).not.toContain("hello-world");
  await page.locator("#stop").click();
  await expect(badge(page)).toHaveText("Stopped");
  await expect(status(page)).toBeEmpty();
  expect(await completion(page)).not.toContain("hello-world");
  await fillSource(page,target);
  await run(page,"Assembly works!\n");
  await expect(status(page)).toContainText("Practical check complete");
});

for (const theme of ["light", "dark"]) test(`Hello learner feedback and historical completion ${theme}`, async ({page}) => {
  test.setTimeout(120000);
  await page.setViewportSize({width:360,height:800});
  await page.goto(fixtureRoute);
  await setTheme(page,theme);
  await expect(page.locator('#run')).toBeEnabled();
  await expect(page.locator('.reference-first-action')).toContainText('With the starter');
  await expect(page.getByRole('link',{name:'Restore starter / Undo restore'})).toHaveAttribute('href','#restore');
  await expect(page.locator('#hello-next-edit')).toBeHidden();
  await run(page,'Hello, RISC-V!\n');
  await expect(page.locator('#hello-next-edit')).toBeInViewport();
  await expect(page.locator('#hello-next-edit')).toContainText('Hello, assembly!');
  await page.screenshot({path:`.artifacts/hello-feedback-${theme}-${test.info().project.name}-next-edit.png`});
  await fillSource(page,messageSource('Hello, assembly!'));
  await run(page,'Hello, assembly!\n');
  await fillSource(page,target);
  await run(page,'Assembly works!\n');
  await expect(status(page)).toHaveText('Practical check complete for this run · saved in this browser');
  await fillSource(page,'.invalid_directive\n'+target);
  await expect(status(page)).toHaveText('Previously completed · saved in this browser');
  await page.locator('#run').click();
  await expect(badge(page)).toHaveText('Error',{timeout:60000});
  await expect(page.locator('#run-status')).toHaveText('See Build and execution messages below for the error.');
  await expect(page.locator('#diagnostics')).toHaveJSProperty('open',true);
  await expect(page.locator('#diagnostic-lines')).toContainText(/invalid_directive/i);
  await expect(page.locator('#diagnostic-lines .diagnostic-link').first()).toBeInViewport();
  await expect(status(page)).toHaveText('Previously completed · saved in this browser');
  await page.screenshot({path:`.artifacts/hello-feedback-${theme}-${test.info().project.name}-error-history.png`});
  await fillSource(page,messageSource('Different'));
  await run(page,'Different\n');
  await expect(status(page)).toHaveText('Previously completed · saved in this browser');
  await fillSource(page,target);
  await run(page,'Assembly works!\n');
  await expect(status(page)).toHaveText('Practical check complete for this run · saved in this browser');
  await page.screenshot({path:`.artifacts/hello-feedback-${theme}-${test.info().project.name}-recovered.png`});
  await page.reload();
  await expect(status(page)).toHaveText('Previously completed · saved in this browser');
  await page.getByRole('link',{name:'Restore starter / Undo restore'}).click();
  await expect(page.locator('#restore')).toBeInViewport();
  await page.locator('#restore').click();
  await expect(page.locator('#source')).toHaveValue(starter);
  await page.locator('#restore').click();
  await expect(page.locator('#source')).toHaveValue(target);
  expect(await completion(page)).toContain('hello-world');
});
