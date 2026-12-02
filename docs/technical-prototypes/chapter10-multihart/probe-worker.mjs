import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const exact = "495ec7625f23d7ffa9988ab7e4b6ff2d1445b4f4";
const web = process.argv[2];
const resourceMode = process.argv.includes("--resource");
assert.ok(web, "Pass the prototype wasm-bindgen output directory");
const gnu = process.env.RISCV_GNU_PREFIX ?? "riscv64-linux-gnu-";
const run = (tool, ...args) => execFileSync(tool, args);
const source = (file) => run("git", "show", `${exact}:content/chapter-10/lock-acquire-release/${file}`);
const hash = data => createHash("sha256").update(data).digest("hex");
const folder = mkdtempSync(join(tmpdir(), "chapter-x-worker-"));
const path = name => join(folder, name);

function build(kind) {
  let input = source("lesson.s").toString();
  if (kind === "normal") input = input.replace(".equ COUNT,1", ".equ COUNT,5");
  else input = input.replace("amoswap.w.rl zero,zero,(s5)", "nop # deliberately omitted release");
  writeFileSync(path("lesson.s"), input);
  writeFileSync(path("lab.ld"), source("lab.ld"));
  run(gnu + "as", "-march=rv64ima_zicsr_zifencei", "-mabi=lp64", "-mno-relax",
    "-o", path("lab.o"), path("lesson.s"));
  run(gnu + "ld", "--no-relax", "-T", path("lab.ld"), "-o", path("lab.elf"), path("lab.o"));
  const elf = readFileSync(path("lab.elf"));
  const symbols = Object.fromEntries(run(gnu + "nm", "-n", path("lab.elf")).toString()
    .split("\n").map(line => line.match(/^([0-9a-f]+)\s+\w\s+(\S+)$/))
    .filter(Boolean).map(([, address, label]) => [label, Number.parseInt(address, 16)]));
  return Buffer.from(JSON.stringify({ kind, source: input, elf: [...elf], symbols,
    sourceSHA256: hash(input), elfSHA256: hash(elf) }));
}

const files = new Map();
const add = (path, type, bytes) => files.set(path, { type, bytes: Buffer.from(bytes) });
try {
  add("/normal.json", "application/json", build("normal"));
  add("/missing-release.json", "application/json", build("missing-release"));
} finally {
  rmSync(folder, { recursive: true, force: true });
}
add("/shell.html", "text/html", "<!doctype html><meta charset=utf-8>" +
  (resourceMode ? '<meta name="viewport" content="width=device-width, initial-scale=1">' : "") +
  "<title>Chapter X isolated worker test</title>");
for (const name of ["technical-worker.mjs", "technical-cache-sw.js"]) {
  add("/" + name, "text/javascript", readFileSync(new URL("./" + name, import.meta.url)));
}
add("/riscv_emu_rust_wasm.js", "text/javascript", readFileSync(join(web, "riscv_emu_rust_wasm.js")));
add("/riscv_emu_rust_wasm_bg.wasm", "application/wasm", readFileSync(join(web, "riscv_emu_rust_wasm_bg.wasm")));
const manifest = [...files].filter(([name]) => name !== "/technical-cache-sw.js")
  .map(([name, file]) => ({ path: name, bytes: file.bytes.length, sha256: hash(file.bytes) }));
add("/manifest.json", "application/json", JSON.stringify(manifest));

let requests = 0;
const server = createServer((request, response) => {
  requests++;
  const file = files.get(request.url);
  if (!file) { response.writeHead(404).end(); return; }
  response.writeHead(200, { "Content-Type": file.type, "Cache-Control": "no-store" });
  response.end(file.bytes);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  headless: true, executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
const resourceSamples = [];
let resourceSession;
async function sampleResource(label) {
  if (!resourceMode) return;
  const { processInfo } = await resourceSession.send("SystemInfo.getProcessInfo");
  const processes = [];
  for (const entry of processInfo) {
    const row = { pid: entry.id, type: entry.type, status: "sampled" };
    try {
      const content = readFileSync(`/proc/${entry.id}/smaps_rollup`, "utf8");
      const value = name => Number(content.match(new RegExp(`^${name}:\\s+(\\d+) kB$`, "m"))?.[1]);
      row.rssKiB = value("Rss");
      row.pssKiB = value("Pss");
      row.privateKiB = value("Private_Clean") + value("Private_Dirty");
      assert.ok(Number.isFinite(row.rssKiB) && Number.isFinite(row.pssKiB));
    } catch (error) {
      row.status = "rss-only";
      row.pssKiB = null;
      row.privateKiB = null;
      try {
        const content = readFileSync(`/proc/${entry.id}/status`, "utf8");
        row.rssKiB = Number(content.match(/^VmRSS:\s+(\d+) kB$/m)?.[1]);
        if (!Number.isFinite(row.rssKiB)) throw new Error("RSS unavailable");
      } catch {
        row.status = "unavailable";
        row.rssKiB = null;
      }
    }
    processes.push(row);
  }
  const sums = rows => Object.fromEntries(["rssKiB", "pssKiB", "privateKiB"].map(key =>
    [key, rows.every(row => Number.isFinite(row[key])) ? rows.reduce((sum, row) => sum + row[key], 0) : null]));
  resourceSamples.push({ label, processes, all: sums(processes),
    renderers: sums(processes.filter(row => row.type === "renderer")) });
}
try {
  if (resourceMode) {
    resourceSession = await browser.newBrowserCDPSession();
    await sampleResource("browser-start");
  }
  const context = await browser.newContext(resourceMode ? {
    viewport: { width: 360, height: 800 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
  } : {});
  const installer = await context.newPage();
  await installer.goto(base + "/shell.html");
  await sampleResource("online-shell-before-cache");
  await installer.evaluate(async () => {
    await navigator.serviceWorker.register("/technical-cache-sw.js");
    await navigator.serviceWorker.ready;
  });
  await installer.reload();
  const verified = await installer.evaluate(async () => {
    if (!navigator.serviceWorker.controller) throw new Error("Isolated cache not controlling");
    const manifestResponse = await fetch("/manifest.json");
    const manifestBytes = await manifestResponse.arrayBuffer();
    const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
    const digestOf = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      byte => byte.toString(16).padStart(2, "0")).join("");
    const cache = await caches.open("chapter-x-prototype-evidence-v1");
    const rows = [];
    for (const item of manifest) {
      const response = await cache.match(item.path);
      if (!response) throw new Error(`Missing cache entry ${item.path}`);
      const bytes = await response.arrayBuffer();
      const digest = await digestOf(bytes);
      if (digest !== item.sha256 || bytes.byteLength !== item.bytes) throw new Error(`Cache mismatch ${item.path}`);
      rows.push({ path: item.path, sha256: digest, bytes: bytes.byteLength });
    }
    return { rows, manifestSHA256: await digestOf(manifestBytes) };
  });
  assert.equal(verified.manifestSHA256, hash(files.get("/manifest.json").bytes));
  await sampleResource("online-cache-verified");
  await installer.close();
  const beforeOffline = requests;
  await context.setOffline(true);
  const page = await context.newPage();
  await page.goto(base + "/shell.html");
  await sampleResource("offline-fresh-shell-before-worker");
  if (resourceMode) await page.exposeBinding("sampleResource", (_, label) => sampleResource(label));
  const dimensions = resourceMode ? await page.evaluate(() => ({ innerWidth, innerHeight,
    visualWidth: visualViewport.width, devicePixelRatio, maxTouchPoints: navigator.maxTouchPoints })) : null;
  if (resourceMode) assert.equal(dimensions.innerWidth, 360);
  const observations = await page.evaluate(async () => {
    const sample = label => typeof window.sampleResource === "function" ? window.sampleResource(label) : Promise.resolve();
    const expect = (condition, message) => { if (!condition) throw new Error(message); };
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const freshWorker = () => {
      const worker = new Worker("/technical-worker.mjs", { type: "module" });
      const messages = [];
      worker.onmessage = event => messages.push(event.data);
      worker.onerror = event => messages.push({ type: "worker-error", error: event.message });
      const send = (command, id, options = {}) => worker.postMessage({ command, id, ...options });
      async function wait(id, type) {
        for (let n = 0; n < 500; n++) {
          const error = messages.find(m => m.type === "worker-error");
          if (error) throw new Error(error.error);
          const result = messages.find(m => m.id === id && m.type === type);
          if (result) return result;
          const rejection = messages.find(m => m.id === id && m.type === "error");
          if (rejection && type !== "error") throw new Error(rejection.error);
          await sleep(10);
        }
        throw new Error(`Timed out waiting for ${id} ${type}`);
      }
      return { worker, messages, send, wait };
    };
    const fresh = o => o.steps === 0 && o.counter === "0" && o.lock === "0" && o.done === "0" &&
      same(o.harts[0].slice(0, 1), o.harts[1].slice(0, 1)) &&
      o.harts[0][3] === "0" && o.harts[1][3] === "0";
    const record = {};
    let harness = freshWorker();
    try {
      harness.send("load", "cold-load", { path: "/normal.json" });
      const loaded = await harness.wait("cold-load", "ready");
      await sample("offline-cold-worker-ready");
      expect(fresh(loaded.observation), "cold worker loaded fresh linked state");
      harness.send("step", "selected-step", { hart: 0 });
      const stepped = await harness.wait("selected-step", "step");
      expect(same(stepped.observation.harts[1], loaded.observation.harts[1]), "selected hart step preserves peer");
      expect(BigInt(stepped.observation.harts[0][0]) === BigInt(loaded.observation.harts[0][0]) + 4n,
        "selected hart actual instruction advances");
      record.cold = { loaded, stepped };

      harness.send("load", "missing-load", { path: "/missing-release.json" });
      const missing = await harness.wait("missing-load", "ready");
      harness.send("run", "cancel-run", { budget: 100000, order: [0, 1] });
      const progress = await harness.wait("cancel-run", "progress");
      await sample("active-run-after-progress");
      harness.send("cancel", "cancel");
      const cancelled = await harness.wait("cancel", "cancelled");
      expect(cancelled.state === "cancelled" && cancelled.generation === missing.generation &&
        cancelled.observation.steps >= progress.observation.steps, "real active run cancellation");
      const cancelIndex = harness.messages.indexOf(cancelled);
      await sleep(75);
      expect(!harness.messages.slice(cancelIndex + 1).some(m => m.id === "cancel-run"),
        "no old progress or terminal after cancellation");
      harness.send("run", "cancelled-run", { budget: 10, order: [0, 1] });
      const rejected = await harness.wait("cancelled-run", "error");
      expect(rejected.state === "cancelled" && same(rejected.observation, cancelled.observation),
        "cancelled result stays frozen until reset");
      record.cancel = { progress, cancelled, rejected };
      await sample("cancelled-worker-frozen");

      harness.send("reset", "reset-one");
      const reset = await harness.wait("reset-one", "ready");
      expect(reset.generation === cancelled.generation + 1 && fresh(reset.observation),
        "reset after cancel creates fresh state");
      harness.send("run", "reset-run", { budget: 100000, order: [1, 1, 1, 0] });
      const resetProgress = await harness.wait("reset-run", "progress");
      harness.send("reset", "reset-during-run");
      const runningReset = await harness.wait("reset-during-run", "ready");
      expect(runningReset.generation === reset.generation + 1 && fresh(runningReset.observation),
        "reset during run creates new generation and fresh state");
      const resetIndex = harness.messages.indexOf(runningReset);
      await sleep(75);
      expect(!harness.messages.slice(resetIndex + 1).some(m => m.id === "reset-run"),
        "no stale events after running reset");
      record.reset = { reset, progress: resetProgress, runningReset };
      await sample("reset-during-run-fresh");

      harness.send("run", "bounded", { budget: 400, order: [0, 1] });
      const timeout = await harness.wait("bounded", "terminal");
      expect(timeout.state === "bounded-no-result" && timeout.selected === 400 &&
        timeout.observation.counter === "1" && timeout.observation.lock === "1",
        "actual bounded omitted-release run reports no result");
      record.timeout = timeout;
      await sample("bounded-no-result");

      harness.send("load", "fresh-normal", { path: "/normal.json" });
      const normal = await harness.wait("fresh-normal", "ready");
      expect(fresh(normal.observation), "new successful project resets state");
      harness.send("run", "normal", { budget: 5000, order: [0, 1] });
      const result = await harness.wait("normal", "terminal");
      expect(result.state === "linked-result" && result.observation.counter === "10" &&
        result.observation.lock === "0" && result.observation.done === "4294967297", "real successful worker result");
      record.result = result;
      await sample("linked-result");
      harness.send("load", "invalid-project", { path: "/missing.json" });
      const invalid = await harness.wait("invalid-project", "error");
      expect(invalid.state === "error" && invalid.observation === null,
        "failed project load clears previous linked result");
      harness.send("run", "invalid-run", { budget: 10, order: [0, 1] });
      const invalidRun = await harness.wait("invalid-run", "error");
      expect(invalidRun.state === "error" && invalidRun.observation === null,
        "failed load cannot reuse stale machine");
      record.invalid = { invalid, invalidRun };
      await sample("invalid-load-cleared");
    } finally {
      harness.worker.terminate();
    }
    harness = freshWorker();
    try {
      harness.send("load", "terminate-load", { path: "/missing-release.json" });
      const preTerminate = await harness.wait("terminate-load", "ready");
      expect(fresh(preTerminate.observation), "fresh worker before termination");
      harness.send("run", "terminate-run", { budget: 100000, order: [0, 1] });
      const activeProgress = await harness.wait("terminate-run", "progress");
      harness.worker.terminate();
      const atTermination = harness.messages.length;
      await sleep(75);
      expect(harness.messages.length === atTermination, "terminated active worker emits no further messages");
      record.termination = { ready: preTerminate, progress: activeProgress };
      await sample("active-worker-terminated");
    } finally {
      harness.worker.terminate();
    }
    harness = freshWorker();
    try {
      harness.send("load", "replacement", { path: "/normal.json" });
      const replacement = await harness.wait("replacement", "ready");
      expect(fresh(replacement.observation) && replacement.generation === 1,
        "replacement worker loads independently from cache");
      harness.send("run", "replacement-run", { budget: 5000, order: [0, 1] });
      const replacementResult = await harness.wait("replacement-run", "terminal");
      expect(replacementResult.state === "linked-result" && same(replacementResult.observation, record.result.observation),
        "replacement actual run reproduces earlier linked result");
      record.replacement = { ready: replacement, result: replacementResult };
      await sample("replacement-linked-result");
    } finally {
      harness.worker.terminate();
    }
    return record;
  });
  await sampleResource("all-workers-terminated");
  if (resourceMode) {
    await page.close();
    await sampleResource("page-closed");
    await context.close();
    await sampleResource("context-closed");
  }
  assert.equal(requests, beforeOffline, "zero server requests during offline page/worker lifecycle");
  console.log(JSON.stringify({ chromium: browser.version(), authoredHead: exact,
    cached: verified.rows, offlineRequested: true, serverRequestsAfterOffline: requests - beforeOffline,
    manifestSHA256: verified.manifestSHA256, observations,
    ...(resourceMode ? { resource: { mode: "desktop-mobile-emulated", dimensions,
      platform: process.platform, arch: process.arch, samples: resourceSamples } } : {}) }));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
