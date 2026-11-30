// Copyright © 2026 Christopher Snow
// Test-only common output configuration, not a learner-facing migration.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "./editor-helpers.js";

const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const messageSource = msg => starter.replace("Hello, RISC-V!", msg);
const target = messageSource("Assembly works!");
const fixtureRoute = "/lessons/system-calls/";
const status = page => page.locator("#opening-check-status");
const badge = page => page.locator("#state-badge");
const output = page => page.locator("#console");
const draftKey = "riscv-assembly-lab:hello-source:v1";
const completionKey = "riscv-assembly-lab:complete:v1";
test.use({storageState:{cookies:[],origins:[]},serviceWorkers:"block"});

async function commonFixture(page) {
  await page.route("**/lessons/system-calls/", async route => {
    const response=await route.fetch();
    const html=await response.text();
    const data=/(<script type="application\/json" id="lesson-data">)([\s\S]*?)(<\/script>)/;
    expect(data.test(html)).toBe(true);
    const body=html.replace(data,(_,before,raw,after)=>{
      const lesson=JSON.parse(raw);
      Object.assign(lesson,{id:"hello-world",kind:"program",referenceShell:"output",starter,sourceName:"hello.s"});
      delete lesson.challenge;
      delete lesson.prediction;
      return before+JSON.stringify(lesson).replaceAll("<","\\u003c")+after;
    }).replace(/(<pre id="console"[^>]*>[\s\S]*?<\/pre>)/,'$1<p id="opening-check-status" role="status"></p>');
    await route.fulfill({response,body});
  });
  await page.goto(fixtureRoute);
  await expect(page.locator("#run")).toBeEnabled();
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
  await commonFixture(page);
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
  await expect(status(page)).toContainText("Practical check complete");
  await expect(output(page)).not.toHaveJSProperty("textContent","Assembly works!\n");
});

test("common output preparation edit retains newer draft and stale genuine result without completion",async({page})=>{
  test.setTimeout(120000);
  const gate=await holdPreparation(page);
  await commonFixture(page);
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
  await commonFixture(page);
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
  await page.goto("/lessons/hello-world/");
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
  await commonFixture(page);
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
  await page.goto("/lessons/hello-world/");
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
  await commonFixture(page);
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
  await commonFixture(page);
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
