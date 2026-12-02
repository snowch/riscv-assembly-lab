// Copyright © 2026 Christopher Snow
import {expect, test} from "@playwright/test";
import {mkdir, readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {offsets, repaired, sourceFor, starter, worked} from "../fixtures/datapath-cases.js";


const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("6a79235a3201afebf4a8d0a53506896dd5f84717");
 expect(manifest.id).toBe("9d62b368dc0fd1932528006dae94ba631c3faa1f2448650620f445195b7ea41a");
 expect(manifest.files).toHaveLength(371);
 console.log("PUBLISHED_CHAPTER3_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

const route = "/lessons/single-cycle-datapath/";
const id = (page,name) => page.locator("#"+name);
const current = page => page.locator('[data-live-step="current"]');
const effect = page => page.locator('[data-live-step="destination"]');
const pc = async page => BigInt((await current(page).textContent()).match(/PC (0x[0-9a-f]+)/)[1]);
const pause = page => expect(id(page,"state-badge")).toHaveText("Paused",{timeout:45000});
async function start(page) {
  await page.getByRole("button",{name:"Start debugging",exact:true}).click();
  await pause(page);
}
async function step(page) {
  const old = await current(page).textContent();
  await id(page,"step").click();
  await pause(page);
  await expect(current(page)).not.toHaveText(old);
}
async function detail(page) {
  await page.getByRole("link",{name:"Detailed actual observations",exact:true}).press("Enter");
  await expect(id(page,"number-observation")).toBeFocused();
}

async function workerState(page) {
  const [worker] = page.workers().filter(w=>new URL(w.url()).pathname.endsWith("/course/worker.js"));
  expect(worker).toBeTruthy();
  return {worker, reading:await worker.evaluate(async()=>{
    const checksum=await crypto.subtle.digest("SHA-256",built.elf);
    return {
      elf:[...new Uint8Array(checksum)].map(x=>x.toString(16).padStart(2,"0")).join(""),
      source:built.program, pc:vm.read_pc().toString(),
      registers:Array.from({length:32},(_,i)=>vm.read_register(i).toString()),
      pauseId,stepCount,token,mode,breakpoints:selectedBreakpoints.map(String),
    };
  })};
}

async function branchModel(page, branchPC, left, taken, capture) {
  const before = await workerState(page);
  const snapshot = await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
  await detail(page);
  await expect(id(page,"fetch-stage-content")).toContainText("Linked word 0x01de0663");
  await page.getByRole("button",{name:"2. Select and compute",exact:true}).press("Enter");
  const hex = value => "0x"+value.toString(16);
  await expect(id(page,"fetch-stage-content")).toContainText("t3 = "+left+" and t4 = 12");
  await expect(id(page,"fetch-stage-content")).toContainText("current PC "+hex(branchPC)+" and signed branch offset 12 to form "+hex(branchPC+12n));
  await expect(id(page,"fetch-stage-content")).toContainText("PC + 4 forms "+hex(branchPC+4n));
  for (const signal of ["branch-pc-input","branch-offset-input","branch-operands","branch-control","pc-four-input","pc-output"])
    await expect(page.locator(`[data-signal="${signal}"]`)).toHaveClass(/selected-wire/);
  for (const suffix of ["candidate","selected"]) {
    await expect(page.locator(`[data-signal="${taken?"target":"sequential"}-${suffix}"]`)).toHaveClass(/selected-wire/);
    await expect(page.locator(`[data-signal="${taken?"sequential":"target"}-${suffix}"]`)).not.toHaveClass(/selected-wire/);
  }
  await expect(page.locator(".datapath-narrow")).toContainText("Current PC + signed branch offset");
  await expect(page.locator(".datapath-narrow")).toContainText("Register file rs1 and rs2 → equality comparator → condition controls next-PC mux");
  await expect(page.locator("[data-datapath-next]")).toHaveText(taken?"Branch target":"PC + 4");
  await capture(taken?"branch-taken-compute":"branch-fallthrough-compute");
  await id(page,"fetch-next").press("Enter");
  await expect(id(page,"fetch-stage-content")).toContainText("Next PC selects "+(taken?"branch target":"PC + 4"));
  await id(page,"fetch-return-step").press("Enter");
  await expect(id(page,"step")).toBeFocused();
  const after = await workerState(page);
  expect(after.worker).toBe(before.worker);
  expect(after.reading).toEqual(before.reading);
  expect(await page.evaluate(()=>window.riscvWorkbench.readingSnapshot())).toEqual(snapshot);
  console.log("BRANCH_CANDIDATES",JSON.stringify({taken,pc:hex(branchPC),offset:12,target:hex(branchPC+12n),sequential:hex(branchPC+4n),
    beforePause:before.reading.pauseId,afterModel:after.reading.pauseId}));
}

async function openHistory(page) {
  const details=page.locator("#fetch-live > details");
  if(!(await details.evaluate(el=>el.open))) await details.locator("summary").click();
  await expect(id(page,"fetch-last")).toBeVisible();
  await expect(id(page,"fetch-registers")).toBeVisible();
}

const matrix = process.env.DATAPATH_VIEWPORT_MATRIX === "1";
const viewports = matrix
  ? [[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme})))
  : [null];
for (const viewport of viewports) {
  const label=viewport ? viewport.width+" "+viewport.theme : "standard";
  test("3.7 actual ADD, LD, both BEQ paths and model-to-Step "+label,async({page},info)=>{
    test.skip(matrix&&info.project.name!=="desktop","Explicit viewport matrix");
    test.setTimeout(120000);
    if(viewport) await page.setViewportSize({width:viewport.width,height:viewport.height});
    const captureDir=".artifacts/datapath-review";
    await mkdir(captureDir,{recursive:true});
    const capture=name=>page.screenshot({path:captureDir+"/"+label.replaceAll(" ","-")+"-"+info.project.name+"-"+name+".png"});
    const crop=(name,locator=page.locator(".datapath-wide:visible,.datapath-narrow:visible"))=>locator.screenshot({path:captureDir+"/"+label.replaceAll(" ","-")+"-"+info.project.name+"-"+name+".png"});
    await page.goto(publicURL(route));
    if(viewport) await setTheme(page,viewport.theme);
    await expect(id(page,"source")).toHaveValue(starter);
    await expect(id(page,"fetch-live")).toBeHidden();
    await expect(page.locator(".build-toolbar .primary:visible")).toHaveText("Start debugging");
    await capture("initial");
    await start(page);
    const P=await pc(page);
    const before=await workerState(page);
    const snapshot=await page.evaluate(()=>window.riscvWorkbench.readingSnapshot());
    expect(before.reading.source).toBe(starter);
    await expect(current(page)).toContainText("0x00730e33");
    await detail(page);
    await expect(id(page,"fetch-stage-count")).toHaveText("Stage 1 of 3");
    await expect(id(page,"fetch-stage-content")).toContainText("Linked word 0x00730e33");
    await expect(id(page,"datapath-diagram")).toHaveAttribute("data-path","add");
    await id(page,"fetch-next").press("Enter");
    await expect(id(page,"fetch-stage-content")).toContainText("Predicted low 64 bits 12");
    await id(page,"fetch-prev").press("Enter");
    await id(page,"fetch-reset").press("Enter");
    await page.getByRole("button",{name:"3. Select writeback and next PC",exact:true}).press("Enter");
    await expect(id(page,"fetch-stage-content")).toContainText("t3 receives the ALU result 12");
    await expect(id(page,"fetch-stage-content")).toContainText("PC + 4");
    await expect(id(page,"fetch-return-step")).toBeInViewport();
    const diagram=page.locator(".datapath-wide:visible,.datapath-narrow:visible");
    await expect(diagram).toHaveCount(1);
    const presentation=await page.locator(".datapath-wide").isVisible()?"wide":"stacked";
    if(viewport) expect(presentation).toBe(viewport.width===360?"stacked":"wide");
    if(presentation==="wide") {
      const overlaps=await diagram.evaluate(svg=>{
        const labels=[...svg.querySelectorAll("text")].map(text=>({name:text.textContent,box:text.getBBox()}));
        return labels.flatMap(({name,box:a},i)=>labels.slice(i+1).filter(({box:b})=>
          Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1 &&
          Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1).map(other=>[name,other.name]));
      });
      expect(overlaps).toEqual([]);
    }
    for(const signal of ["alu-rs1","alu-rs2","alu-mux","alu-out","alu-value","writeback","sequential-candidate"])
      await expect(page.locator(`[data-signal="${signal}"]`)).toHaveClass(/selected-wire/);
    await capture("add-prediction");
    await crop("add-diagram",diagram);
    if(viewport?.theme==="dark") await id(page,"fetch-return-step").press("Enter");
    else {
      await expect(id(page,"fetch-return-step")).toBeInViewport();
      const link=await id(page,"fetch-return-step").boundingBox();
      await page.mouse.click(link.x+link.width/2,link.y+link.height/2);
    }
    await expect(id(page,"step")).toBeFocused();
    await expect(id(page,"step")).toBeInViewport();
    const afterNavigation=await workerState(page);
    expect(afterNavigation.worker).toBe(before.worker);
    expect(afterNavigation.reading).toEqual(before.reading);
    expect(await page.evaluate(()=>window.riscvWorkbench.readingSnapshot())).toEqual(snapshot);
    await step(page);
    expect(await pc(page)).toBe(P+4n);
    await expect(effect(page)).toContainText("Actual t3 = 12 (previous 99)");
    await expect(current(page)).toContainText("0x0082be83");
    await expect(id(page,"datapath-diagram")).toHaveAttribute("data-path","load");
    const loadPause=await workerState(page);
    expect(loadPause.reading.pauseId).toBe(before.reading.pauseId+1);
    await capture("actual-add");
    await detail(page);
    await expect(id(page,"fetch-stage-content")).toContainText("Linked word 0x0082be83");
    await page.getByRole("button",{name:"2. Select and compute",exact:true}).press("Enter");
    await expect(id(page,"fetch-stage-content")).toContainText("computes address");
    await expect(id(page,"fetch-stage-content")).toContainText("Linked initial data word 12");
    await expect(id(page,"datapath-route")).toContainText("data memory → writeback");
    for(const signal of ["alu-rs1","alu-offset","alu-mux","alu-out","load-address","load-value","writeback"])
      await expect(page.locator(`[data-signal="${signal}"]`)).toHaveClass(/selected-wire/);
    await expect(page.locator('[data-signal="alu-value"]')).not.toHaveClass(/selected-wire/);
    await capture("load-model");
    await crop("load-diagram");
    await id(page,"fetch-next").press("Enter");
    await id(page,"fetch-return-step").press("Enter");
    await step(page);
    expect(await pc(page)).toBe(P+8n);
    await expect(effect(page)).toContainText("Actual t4 = 12 (previous 88)");
    await expect(id(page,"datapath-diagram")).toHaveAttribute("data-path","branch");
    await expect(id(page,"datapath-diagram")).toHaveAttribute("data-pc-path","target");
    await capture("actual-load");
    await branchModel(page,P+8n,12,true,async name=>{
      await capture(name);
      await crop(name+"-diagram");
    });
    await step(page);
    expect(await pc(page)).toBe(P+20n);
    await expect(effect(page)).toContainText("No integer register changed");
    await expect(id(page,"fetch-model")).toBeHidden();
    await expect(id(page,"fetch-unavailable")).toContainText("ADD, LD, BEQ and BNE only");
    await capture("taken");
    await detail(page);
    await openHistory(page);
    await expect(id(page,"fetch-last")).toContainText("Last observed step");
    await expect(id(page,"fetch-last")).toContainText("beq");
    await crop("taken-history",id(page,"fetch-live"));
    await step(page);
    await expect(effect(page)).toContainText("Actual t5 = 1");
    expect(await pc(page)).toBe(P+24n);
    await detail(page);
    await openHistory(page);
    for(const value of ["t1 = 7","t2 = 5","t3 = 12","t4 = 12","t5 = 1"])
      await expect(id(page,"fetch-registers")).toContainText(value);
    await crop("result-registers",id(page,"fetch-live"));
    await id(page,"continue").click();
    await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:45000});
    await expect(id(page,"fetch-live")).toBeHidden();

    const edited=sourceFor(worked[1]);
    await fillSource(page,edited);
    await start(page);
    const newPC=await pc(page);
    await step(page);
    await expect(effect(page)).toContainText("Actual t3 = 11");
    await step(page);
    await expect(id(page,"datapath-diagram")).toHaveAttribute("data-pc-path","sequential");
    await branchModel(page,newPC+8n,11,false,async name=>{
      await capture(name);
      await crop(name+"-diagram");
    });
    await step(page);
    expect(await pc(page)).toBe(newPC+12n);
    await expect(effect(page)).toContainText("No integer register changed");
    await capture("fallthrough");
    await detail(page);
    await openHistory(page);
    await expect(id(page,"fetch-model")).toBeHidden();
    await expect(id(page,"fetch-last")).toContainText("Last observed step");
    await expect(id(page,"fetch-last")).toContainText("beq");
    await crop("fallthrough-history",id(page,"fetch-live"));
    const geometry=await page.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      return {sourceActionGap:rect(".build-toolbar").top-rect("#source-editor").bottom,
        feedbackGap:rect("#chapter-live-step").top-rect(".build-toolbar").bottom,
        overflow:document.documentElement.scrollWidth-innerWidth};
    });
    expect(Math.abs(geometry.sourceActionGap)).toBeLessThanOrEqual(16);
    expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);
    expect(geometry.overflow).toBeLessThanOrEqual(0);
    console.log("DATAPATH",JSON.stringify({label,geometry,presentation,actualPC:(await pc(page)).toString(),
      beforePause:before.reading.pauseId,afterModel:afterNavigation.reading.pauseId,afterStep:loadPause.reading.pauseId}));
  });
}

test("3.7 actual edited LD offsets, separate BNE repair, stale source and exact export",async({page})=>{
  test.setTimeout(120000);
  await page.goto(publicURL(route));
  for (const input of offsets) {
    await fillSource(page,sourceFor(input));
    await start(page);
    await step(page);
    await id(page,"fetch-next").press("Enter");
    await expect(id(page,"fetch-stage-content")).toContainText("Linked initial data word "+input.loaded);
    await step(page);
    await expect(effect(page)).toContainText("Actual t4 = "+input.loaded);
    await id(page,"stop").click();
    await expect(id(page,"fetch-live")).toBeHidden();
  }
  const workedSource=sourceFor(offsets[1]);
  await page.locator('[data-chapter-draft="exercise"]').first().click();
  const repairedSource=sourceFor(repaired[3],"bne");
  await fillSource(page,repairedSource);
  await start(page);
  await step(page);
  await step(page);
  await expect(current(page)).toContainText("0x01de1663");
  await expect(id(page,"datapath-diagram")).toHaveAttribute("data-pc-path","target");
  await step(page);
  await step(page);
  await expect(effect(page)).toContainText("Actual t5 = 1");
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download code",exact:true}).click();
  expect(await readFile(await (await download).path(),"utf8")).toBe(repairedSource);
  await fillSource(page,repairedSource.replace("ld t4,8(t0)","ld t4,8(not_a_register)"));
  await expect(id(page,"fetch-live")).toBeHidden();
  await expect(id(page,"chapter-live-step")).toBeHidden();
  await page.getByRole("button",{name:"Start debugging",exact:true}).click();
  await expect(id(page,"state-badge")).toHaveText("Error",{timeout:45000});
  await expect(id(page,"fetch-live")).toBeHidden();
  await fillSource(page,repairedSource);
  await start(page);
  await expect(current(page)).toContainText("0x00730e33");
  await id(page,"stop").click();
  await page.locator('[data-chapter-draft="explore"]').first().click();
  await expect(id(page,"source")).toHaveValue(workedSource);
});

test.describe("3.7 fresh preparation cancellation and undo with reduced motion",()=>{
  test.use({serviceWorkers:"block"});
  test("cancel actual preparation, step an edit, restore and undo without stale readings",async({page})=>{
    test.setTimeout(120000);
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.addInitScript(()=>{window.SharedWorker=undefined;});
    const requested=Promise.withResolvers(),release=Promise.withResolvers();
    await page.route("**/as-new.wasm",async route=>{
      requested.resolve();
      await release.promise;
      await route.continue().catch(()=>{});
    });
    const workers=[];
    page.on("worker",worker=>{
      if(new URL(worker.url()).pathname.endsWith("/course/worker.js")) workers.push(worker);
    });
    await page.goto(publicURL(route));
    await page.getByRole("button",{name:"Start debugging",exact:true}).click();
    try {
      await requested.promise;
      await id(page,"stop").click({timeout:15000});
      await expect(id(page,"state-badge")).toHaveText("Stopped");
      await expect(id(page,"fetch-live")).toBeHidden();
    } finally {
      release.resolve();
    }
    expect(workers).toHaveLength(0);
    const edited=sourceFor(worked[1]);
    await fillSource(page,edited);
    await start(page);
    await detail(page);
    await id(page,"fetch-next").press("Enter");
    await expect(id(page,"fetch-stage-content")).toContainText("Predicted low 64 bits 11");
    expect(await page.evaluate(()=>matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
    expect(await id(page,"datapath-diagram").evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
    await id(page,"fetch-next").press("Enter");
    await id(page,"fetch-return-step").press("Enter");
    await step(page);
    await expect(effect(page)).toContainText("Actual t3 = 11");
    await id(page,"stop").click();
    const restore=page.getByRole("button",{name:"Restore starter",exact:true});
    if(!(await restore.isVisible())) await id(page,"workspace-tools-toggle").click();
    await restore.click();
    await expect(id(page,"source")).toHaveValue(starter);
    await expect(id(page,"fetch-live")).toBeHidden();
    await page.getByRole("button",{name:"Undo restore",exact:true}).click();
    await expect(id(page,"source")).toHaveValue(edited);
    await expect(id(page,"fetch-live")).toBeHidden();
    await start(page);
    await step(page);
    await expect(effect(page)).toContainText("Actual t3 = 11");
  });
});

test("3.7 actual saved release steps offline with a non-file-backed data label",async({page,context},info)=>{
  test.skip(info.project.name!=="desktop","One packaged release");
  test.setTimeout(160000);
  const root=path.resolve(".build/site");
  const mime={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",
    ".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
  const server=http.createServer(async(request,response)=>{
    const pathname=new URL(request.url,"http://127.0.0.1").pathname;
    const file=path.join(root,pathname.endsWith("/")?pathname+"index.html":pathname);
    try {
      const bytes=await readFile(file);
      response.setHeader("Content-Type",mime[path.extname(file)]??"application/octet-stream");
      response.end(bytes);
    } catch {
      response.statusCode=404;
      response.end();
    }
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  try {
    await page.goto(base+"/");
    await id(page,"app-status-open").click();
    await id(page,"download-update").click();
    await expect(id(page,"version-status")).toContainText("Downloaded and ready",{timeout:120000});
    await context.setOffline(true);
    await page.goto(base+route);
    const bssSource=starter.replace(".data\n",".bss\n").replace(".dword 23,12,19",".zero 24");
    await fillSource(page,bssSource);
    await page.getByRole("button",{name:"Start debugging",exact:true}).click();
    await expect(id(page,"runner-intro")).toBeVisible();
    await id(page,"runner-intro").locator("[data-continue]").click();
    await pause(page);
    await step(page);
    await detail(page);
    await id(page,"fetch-next").press("Enter");
    await expect(id(page,"fetch-stage-content")).toContainText("No initial word");
    await expect(id(page,"fetch-stage-content")).not.toContainText("Initial data word 0");
    await id(page,"fetch-next").press("Enter");
    await id(page,"fetch-return-step").press("Enter");
    const prior=await workerState(page);
    expect(prior.reading.source).toBe(bssSource);
    await step(page);
    await expect(effect(page)).toContainText("Actual t4 = 0 (previous 88)");
    await id(page,"stop").click();
    await expect(id(page,"fetch-live")).toBeHidden();
  } finally {
    await context.setOffline(false);
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
});
