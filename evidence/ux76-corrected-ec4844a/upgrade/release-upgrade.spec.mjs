// Real two-release upgrade qualification; no mocked runtime, storage seeding or forced storage migration.
import { expect, test } from "@playwright/test";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, sep, extname } from "node:path";
import { fillSource } from "../../tests/browser/editor-helpers.js";

const legacyRoot = resolve(process.env.PARITY_LEGACY_SITE ?? ".build/legacy-site");
const candidateRoot = resolve(process.env.PARITY_SITE ?? ".build/site");
const starter = await readFile(new URL("../../site/hello.s", import.meta.url), "utf8");
const target = starter.replace("Hello, RISC-V!", "Assembly works!");
const edited = starter.replace("Hello, RISC-V!", "Recovered old draft") + "\n# original user notes\n";
const key = "riscv-assembly-lab:hello-source:v1";
const undoKey = key + ":undo-restore";
const otherKey = "riscv-assembly-lab:addition:explore:v2";
const completeKey = "riscv-assembly-lab:complete:v1";
const mime = { ".html":"text/html", ".js":"text/javascript", ".mjs":"text/javascript", ".json":"application/json", ".css":"text/css", ".svg":"image/svg+xml", ".wasm":"application/wasm", ".png":"image/png", ".webp":"image/webp" };
const legacy = JSON.parse(await readFile(resolve(legacyRoot,"release.json"),"utf8"));
const candidate = JSON.parse(await readFile(resolve(candidateRoot,"release.json"),"utf8"));
let root = legacyRoot, server, base;

async function file(root,name) {
  const path = resolve(root,"."+name);
  if (!path.startsWith(root+sep)) return null;
  try {
    if (!(await stat(path)).isFile()) return null;
    return path;
  } catch { return null; }
}

test.beforeAll(async () => {
  expect(legacy.id).not.toBe(candidate.id);
  server = createServer(async (req,res) => {
    try {
      let name = decodeURIComponent(new URL(req.url,"http://localhost").pathname);
      if (name.endsWith("/")) name += "index.html";
      let path = await file(root,name);
      // Older open client can still request immutable previous-release assets.
      if (!path && name.startsWith("/releases/"+legacy.id+"/")) path = await file(legacyRoot,name);
      if (!path) { res.writeHead(404); res.end(); return; }
      res.setHeader("Content-Type",mime[extname(path)] ?? "application/octet-stream");
      res.setHeader("Cache-Control","no-cache");
      res.end(await readFile(path));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  base = "http://127.0.0.1:"+server.address().port;
  console.log("UPGRADE_RELEASES",JSON.stringify({legacy:{commit:legacy.commit,id:legacy.id},candidate:{commit:candidate.commit,id:candidate.id}}));
});
test.afterAll(async () => {
  server?.closeAllConnections();
  if (server) await new Promise(r=>server.close(r));
});
async function stored(page,key) { return page.evaluate(key=>localStorage.getItem(key),key); }
async function release(page,id) { await expect(page.locator('meta[name="gpu-release"]')).toHaveAttribute("content",id,{timeout:60000}); }
async function ready(page,source) {
  await expect(page.locator("#source")).toHaveValue(source);
  await expect(page.locator("#run")).toBeEnabled();
}
async function run(page,stdout) {
  await page.getByRole("button",{name:"Build & Run",exact:true}).click();
  await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
  await expect(page.locator("#console")).toHaveJSProperty("textContent",stdout);
}
async function download(page,source) {
  const pending=page.waitForEvent("download");
  if (!(await page.locator("#download").isVisible())) await page.locator("#workspace-tools-toggle").click();
  await page.locator("#download").click();
  const artifact=await pending;
  expect(artifact.suggestedFilename()).toBe("hello.s");
  expect(await readFile(await artifact.path(),"utf8")).toBe(source);
}

test("real older release creates completion, other draft and Undo restore; updates and runs offline on same origin", async ({page,context},info) => {
  await page.goto(base+"/lessons/hello-world/");
  await release(page,legacy.id);
  await ready(page,starter);
  await expect(page.locator("#opening-check-status")).toBeEmpty();
  expect(await stored(page,key)).toBeNull();
  expect(await stored(page,undoKey)).toBeNull();
  await fillSource(page,target);
  await run(page,"Assembly works!\n");
  await expect(page.locator("#opening-check-status")).toContainText("Practical check complete");
  expect(JSON.parse(await stored(page,completeKey))).toContain("hello-world");
  await fillSource(page,edited);
  await page.getByRole("button",{name:"Restore starter",exact:true}).click();
  await ready(page,starter);
  expect(await stored(page,key)).toBe(starter);
  expect(await stored(page,undoKey)).toBe(edited);
  await expect(page.getByRole("button",{name:"Undo restore",exact:true})).toBeVisible();

  // Create independent course progress/draft through another actual lesson, not storage setup.
  const other=await context.newPage();
  await other.goto(base+"/lessons/addition/");
  await release(other,legacy.id);
  await expect(other.locator("#run")).toBeEnabled();
  const otherSource="li t0,19\nli t1,23\nadd t2,t0,t1\n# independent user draft\n";
  await fillSource(other,otherSource);
  await other.locator("#lesson-complete").check();
  const savedOther=await stored(other,otherKey);
  expect(savedOther).toBe(otherSource);
  const savedComplete=JSON.parse(await stored(page,completeKey)).sort();
  expect(savedComplete).toEqual(["addition","hello-world"]);

  // Save legacy release and switch only the local server's active root.
  await page.locator("#app-status-open").click();
  await page.locator("#download-update").click();
  await expect(page.locator("#version-status")).toContainText("Downloaded and ready",{timeout:120000});
  await page.locator("#app-status-close").click();
  root=candidateRoot;
  await page.locator("#app-status-open").click();
  await page.locator("#app-status-details").evaluate(el=>el.open=true);
  await page.locator("#check-update").click();
  await expect(page.locator("#download-update")).toHaveText("Update offline copy");
  await page.locator("#download-update").click();
  await expect(page.locator("#restart-update")).toBeVisible({timeout:120000});
  await page.locator("#restart-update").click();
  await release(page,candidate.id);
  await release(other,candidate.id);
  await ready(page,starter);
  await expect(page.locator("#opening-check-status")).toHaveText("Previously completed · saved in this browser");
  await expect(page.getByRole("button",{name:"Undo restore",exact:true})).toBeVisible();
  await expect(other.locator("#source")).toHaveValue(otherSource);
  await expect(other.locator("#lesson-complete")).toBeChecked();
  expect(JSON.parse(await stored(page,completeKey)).sort()).toEqual(savedComplete);
  expect(await stored(other,otherKey)).toBe(savedOther);
  await page.screenshot({path:info.outputPath("upgraded-undo.png")});

  // Reload candidate entirely offline, then retrieve old source and genuinely execute it.
  await context.setOffline(true);
  await page.reload();
  await release(page,candidate.id);
  await ready(page,starter);
  await page.getByRole("button",{name:"Undo restore",exact:true}).click();
  await ready(page,edited);
  await download(page,edited);
  await run(page,"Recovered old draft\n");
  await expect(page.locator("#opening-check-status")).toHaveText("Previously completed · saved in this browser");
  await page.screenshot({path:info.outputPath("offline-recovered-output.png")});
  await page.reload();
  await release(page,candidate.id);
  await ready(page,edited);
  await expect(page.getByRole("button",{name:"Restore starter",exact:true})).toBeVisible();
  expect(JSON.parse(await stored(page,completeKey)).sort()).toEqual(savedComplete);
  expect(await stored(other,otherKey)).toBe(savedOther);
  await other.close();
  console.log("UPGRADE_COMPLETE",JSON.stringify({ legacy:legacy.id,candidate:candidate.id, completion:savedComplete, sameOrigin:true, offlineOutput:"Recovered old draft\n", sourceExportExact:true, persistedUndoConsumed:true }));
});
