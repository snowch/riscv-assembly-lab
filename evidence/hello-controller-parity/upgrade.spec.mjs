// Legacy profile fixtures for #75 Stage B. No replacement runtime or simulated output.
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "../../tests/browser/editor-helpers.js";

const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const messageSource = msg => starter.replace("Hello, RISC-V!", msg);
const draftKey = "riscv-assembly-lab:hello-source:v1";
const undoKey = draftKey + ":undo-restore";
const completionKey = "riscv-assembly-lab:complete:v1";
const otherKey = "riscv-assembly-lab:meet-the-machine:explore:v2";
const otherValue = "# unrelated saved lesson; keep byte-for-byte\n";
const base = "http://127.0.0.1:4275";
const completionText = "Practical check complete";
const correct = messageSource("Assembly works!");
const oldDraft = messageSource("A saved nonstarter draft") + "\n# Keep this note and trailing newline.\n";

async function profile(browser, entries) {
  const context = await browser.newContext({
    baseURL: base, viewport: { width: 768, height: 1024 },
    acceptDownloads: true,
    storageState: { cookies: [], origins: [{
      origin: base,
      localStorage: Object.entries({ [otherKey]: otherValue, ...entries }).map(([name, value]) => ({ name, value })),
    }] },
  });
  const page = await context.newPage();
  await page.goto("/lessons/hello-world/");
  await expect(page.locator("#run")).toBeEnabled();
  return { context, page };
}

async function idle(page, source, completed = false) {
  await expect(page.locator("#source")).toHaveValue(source);
  await expect(page.locator("#run")).toBeEnabled();
  await expect(page.locator("#state-badge")).toHaveText("Ready");
  await expect(page.locator("#runner-intro")).toBeHidden();
  await expect(page.locator("#opening-check-status"))[completed ? "toContainText" : "toBeEmpty"](...(completed ? [completionText] : []));
}
async function run(page, output) {
  await page.getByRole("button", {name:"Build & Run",exact:true}).click();
  await expect(page.locator("#state-badge")).toHaveText("Finished", { timeout: 60000 });
  await expect(page.locator("#console")).toHaveJSProperty("textContent", output);
}
async function checkDownload(page, expected) {
  const downloadPromise = page.waitForEvent("download");
  // Candidate may place the download action under Tools; keep the visible user route.
  const action = page.locator("#download");
  if (!(await action.isVisible())) await page.locator("#workspace-tools-toggle").click();
  await action.click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(download.suggestedFilename()).toBe("hello.s");
  expect(await readFile(path, "utf8")).toBe(expected);
}
async function storage(page, key) {
  return page.evaluate(key => localStorage.getItem(key), key);
}
async function unrelatedUnchanged(page) {
  expect(await storage(page, otherKey)).toBe(otherValue);
}

test("legacy nonstarter draft + independent lesson progress survive reload, exact export and actual run", async ({browser}) => {
  const {context,page} = await profile(browser, {
    [draftKey]:oldDraft, [completionKey]:JSON.stringify(["meet-the-machine"]),
  });
  try {
    await idle(page,oldDraft);
    await checkDownload(page,oldDraft);
    await run(page,"A saved nonstarter draft\n");
    await expect(page.locator("#opening-check-status")).toBeEmpty();
    await page.reload();
    await idle(page,oldDraft);
    expect(JSON.parse(await storage(page,completionKey))).toEqual(["meet-the-machine"]);
    await unrelatedUnchanged(page);
  } finally { await context.close(); }
});

test("legacy durable Undo restore retrieves exact prior source across reload; then genuine completion", async ({browser}) => {
  const {context,page} = await profile(browser, {
    [draftKey]:starter, [undoKey]:correct, [completionKey]:JSON.stringify(["meet-the-machine"]),
  });
  try {
    await idle(page,starter);
    await page.getByRole("button",{name:"Undo restore",exact:true}).click();
    await expect(page.locator("#source")).toHaveValue(correct);
    await page.reload();
    await idle(page,correct);
    await expect(page.getByRole("button",{name:"Restore starter",exact:true})).toBeVisible();
    await checkDownload(page,correct);
    await run(page,"Assembly works!\n");
    await expect(page.locator("#opening-check-status")).toContainText(completionText);
    await page.reload();
    await idle(page,correct,true);
    expect(JSON.parse(await storage(page,completionKey)).sort()).toEqual(["hello-world","meet-the-machine"]);
    await unrelatedUnchanged(page);
  } finally { await context.close(); }
});

test("legacy stored completion is historical progress, not fabricated current output", async ({browser}) => {
  const {context,page} = await profile(browser, {
    [draftKey]:oldDraft, [completionKey]:JSON.stringify(["hello-world","meet-the-machine"]),
  });
  try {
    await idle(page,oldDraft,true);
    await expect(page.locator("#console")).not.toHaveJSProperty("textContent","Assembly works!\n");
    await run(page,"A saved nonstarter draft\n");
    await expect(page.locator("#opening-check-status")).toContainText(completionText);
    await page.reload();
    await idle(page,oldDraft,true);
    expect(JSON.parse(await storage(page,completionKey)).sort()).toEqual(["hello-world","meet-the-machine"]);
    await unrelatedUnchanged(page);
  } finally { await context.close(); }
});

test("legacy empty draft differs from missing key and survives restore/undo/reload", async ({browser}) => {
  const {context,page} = await profile(browser, {[draftKey]:""});
  try {
    await idle(page,"");
    await checkDownload(page,"");
    await page.getByRole("button",{name:"Restore starter",exact:true}).click();
    await expect(page.locator("#source")).toHaveValue(starter);
    await page.reload();
    await idle(page,starter);
    await page.getByRole("button",{name:"Undo restore",exact:true}).click();
    await expect(page.locator("#source")).toHaveValue("");
    await page.reload();
    await idle(page,"");
    await unrelatedUnchanged(page);
  } finally { await context.close(); }
});

test("fresh profile has no auto-run and does not complete for source-only target text", async ({browser}) => {
  const {context,page} = await profile(browser,{});
  try {
    await idle(page,starter);
    await expect(page.locator("#console")).not.toHaveJSProperty("textContent","Assembly works!\n");
    await fillSource(page,messageSource("Not the target") + "\n# Assembly works!\n");
    await run(page,"Not the target\n");
    await expect(page.locator("#opening-check-status")).toBeEmpty();
    await fillSource(page,correct);
    await run(page,"Assembly works!\n");
    await expect(page.locator("#opening-check-status")).toContainText(completionText);
    await page.reload();
    await idle(page,correct,true);
    await unrelatedUnchanged(page);
  } finally { await context.close(); }
});

test("saved exact release restores legacy undo and runs edited complete source offline", async ({browser}) => {
  test.setTimeout(300000);
  const {context,page} = await profile(browser,{
    [draftKey]:starter,[undoKey]:oldDraft,[completionKey]:JSON.stringify(["meet-the-machine"]),
  });
  try {
    await idle(page,starter);
    const release = await page.locator('meta[name="gpu-release"]').getAttribute("content");
    expect(release).toMatch(/^[a-f0-9]{64}$/);
    await page.locator("#app-status-open").click();
    await page.locator("#download-update").click();
    await expect(page.locator("#version-status")).toContainText("Downloaded and ready",{timeout:180000});
    await context.setOffline(true);
    await page.reload();
    await idle(page,starter);
    await expect(page.locator('meta[name="gpu-release"]')).toHaveAttribute("content",release);
    await page.getByRole("button",{name:"Undo restore",exact:true}).click();
    await expect(page.locator("#source")).toHaveValue(oldDraft);
    await fillSource(page,correct);
    await run(page,"Assembly works!\n");
    await expect(page.locator("#opening-check-status")).toContainText(completionText);
    await checkDownload(page,correct);
    await page.reload();
    await idle(page,correct,true);
    await unrelatedUnchanged(page);
    expect(JSON.parse(await storage(page,completionKey)).sort()).toEqual(["hello-world","meet-the-machine"]);
  } finally { await context.close(); }
});
