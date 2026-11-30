// Published Chapter II smoke, adapted from the merged chapter-navigation test.
// Only the explicit --rehearsal BASE option permits a local server; never use it as published evidence.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { setTheme } from "../../tests/browser/theme-control.js";
import { fillSource } from "../../tests/browser/editor-helpers.js";
import { alternative,broken,scaffold,withInput } from "../../tests/fixtures/digit-counter-cases.js";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const commit="317e19c4aa28665cf61a76b7f4811e61f6e7ce23";
const releaseId="d81ef44f1fa3079eb9af4e0d392b171e48191cd00607d613acdee4f886f72988";
const live="https://snowch.github.io/riscv-assembly-lab/";
const rehearsal=process.argv[2]==="--rehearsal";
const base=rehearsal?new URL(process.argv[3]).href:live;
const out=resolve(process.env.EVIDENCE_DIR||resolve(root,".artifacts",rehearsal?"chapter2-smoke-rehearsal":"chapter2-published-smoke"));
await mkdir(out,{recursive:true});
const write=(name,value)=>writeFile(resolve(out,name),JSON.stringify(value,null,2)+"\n");
const results={mode:rehearsal?"LOCAL REHEARSAL — NOT PUBLISHED EVIDENCE":"ACTUAL PUBLISHED GITHUB PAGES",base,commit,release:releaseId,started:new Date().toISOString(),routes:[],observations:[],files:[],status:"RUNNING"};
console.log("MODE",results.mode,base);
const digest=buffer=>createHash("sha256").update(buffer).digest("hex");
const download=url=>execFileSync("curl",["-fsSL","--max-time","60","-H","Cache-Control: no-cache",url],{maxBuffer:25*1024*1024});
const opening=["hello-world","meet-the-machine","source-to-machine","program-structure","add-inside-processor","focus-on-instructions","write-your-own-program","take-program-outside"];
const chapter2=["read-bits","one-pattern-two-readings","add-subtract","carry-overflow","word-results","change-selected-bits","shift-and-sign","compare-same-bits","branch-next-pc","jump-next-pc","loop-sum","multiply-halves","divide-and-remainder","decimal-digit-counter"];
const sequence=opening;
const el=(page,id)=>page.locator("#"+id);
const next=page=>page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/});
const nextHref=page=>next(page).getAttribute("href");
const chapter="Chapter 1 — Meet the machine";
let manifest,browser;
const contexts=[];
async function makeContext(options={}){
  const context=await browser.newContext({viewport:{width:1440,height:1000},...options});contexts.push(context);return context;
}
async function routeCheck(page,id,mode,checkSource=false){
  await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
  await expect(page.locator('meta[name="gpu-release"]')).toHaveAttribute("content",releaseId);
  await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText(opening.includes(id)?chapter:"Chapter 2 — Integer assembly");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"horizontal overflow "+id);
  if(checkSource){
    const source=await readFile(resolve(root,"content/chapter-2",id+".s"),"utf8");
    await expect(el(page,"source")).toHaveValue(source);
    await expect(el(page,"focus-source")).toHaveAttribute("aria-pressed","false");
    await expect(el(page,"debug")).toHaveCount(1);
  }
  results.routes.push({mode,id,url:page.url(),next:await nextHref(page),sourceChecked:checkSource});
}
async function capture(page,name,all=false){
  if(!all){await page.screenshot({path:resolve(out,name+".png"),fullPage:true});return;}
  const width=page.viewportSize().width,height=page.viewportSize().height;
  for(const w of [360,768,1024,1440]){
    await page.setViewportSize({width:w,height:1000});
    for(const theme of ["light","dark"]){
      await setTheme(page,theme);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow "+name+" "+w+" "+theme);
      await page.screenshot({path:resolve(out,name+"-"+w+"-"+theme+".png"),fullPage:true});
    }
  }
  await page.setViewportSize({width,height});
  await setTheme(page,"light");
}
async function snapshot(page,label,selectors,all=false){
  const values={};
  for(const [name,selector] of Object.entries(selectors)){values[name]=await page.locator(selector).first().textContent();}
  results.observations.push({label,url:page.url(),values});
  console.log("PASS",label,JSON.stringify(values));
  await capture(page,label,all);
}
async function startAction(page,id){
  await el(page,id).click();
  const intro=el(page,"runner-intro");
  await intro.waitFor({state:"visible",timeout:7000}).catch(()=>{});
  if(await intro.isVisible()){await intro.locator("[data-continue]").click();console.log("Acknowledged actual runner introduction",id);}
}
async function finish(page){await el(page,"continue").click();await expect(el(page,"state-badge")).toHaveText("Finished",{timeout:90000});}
async function menu(page,id){
  const toggle=el(page,"course-toggle"),panel=el(page,"course-navigation");
  await expect(toggle).toBeEnabled();await expect(panel).toBeHidden();
  await toggle.press("Enter");await expect(panel).toBeVisible();
  await expect(panel.locator('.chapter-menu-group[data-course-module="chapter-1"]')).toHaveJSProperty("open",true);
  await expect(panel.locator('.chapter-menu-group[data-course-module="chapter-1"] a')).toHaveCount(8);
  await expect(panel.locator('a[aria-current="page"]')).toHaveAttribute("href",`../${id}/`);
  await expect(panel.locator("[data-completion]")).toHaveCount(82);
  return toggle;
}
try {
  manifest=JSON.parse(download(base+"release.json"));assert.equal(manifest.commit,commit);assert.equal(manifest.id,releaseId);
  const expected=JSON.parse(await readFile(resolve(root,".build/site/release.json"),"utf8"));
  assert.equal(expected.commit,commit);assert.equal(expected.id,releaseId);
  assert.deepEqual(manifest.files,expected.files);
  await write("release.json",manifest);await write("expected-release.json",expected);
  const immutable=JSON.parse(download(base+"releases/"+releaseId+"/release.json"));
  assert.equal(immutable.id,releaseId);assert.deepEqual(immutable.files,manifest.files);
  await write("immutable-release.json",immutable);
  const paths=["course/catalog.json","images/boot-checkpoint.bin","vendor/runtime/riscv_emu_rust_wasm_bg.wasm",...chapter2.map(id=>"lessons/"+id+"/index.html")];
  for(const path of paths){
    const expectedFile=manifest.files.find(f=>f.path===path);assert.ok(expectedFile,path);
    // Immutable payload paths correspond byte-for-byte to the manifest, unlike top-level deployment metadata.
    const data=download(base+"releases/"+releaseId+"/"+path);
    assert.equal(data.length,expectedFile.bytes,path);assert.equal(digest(data),expectedFile.sha256,path);
    results.files.push(expectedFile);
  }
  console.log("PASS release manifest, all 315 expected payload entries and 17 fetched immutable payload hashes",manifest.commit,manifest.id);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",headless:true,...(!rehearsal&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})});
  const online=await makeContext(),page=await online.newPage();
  await page.goto(base,{waitUntil:"domcontentloaded"});
  await expect(page.locator('meta[name="gpu-release"]')).toHaveAttribute("content",releaseId);
  await expect(el(page,"course-progress")).toHaveText("82 lessons · 0 marked complete in this browser.");
  await page.locator("#course-contents > summary").click();await page.locator("#chapter-2 > summary").click();
  await expect(el(page,"chapter-2").locator("li")).toHaveCount(14);
  await capture(page,"online-chapter-overview",true);
  await page.getByRole("link",{name:/Start the course/}).click();
  for(const id of opening){await routeCheck(page,id,"online");await next(page).click();}
  for(const id of chapter2){
    await routeCheck(page,id,"online",true);
    if(id==="read-bits"||id==="branch-next-pc"||id==="decimal-digit-counter")await capture(page,"online-"+id+"-initial");
    await next(page).click();
  }
  await expect(page).toHaveURL(/\/lessons\/addition\/$/);
  console.log("PASS actual online Chapter I through all 14 Chapter II routes, exact source and next legacy route");
  await online.close();
  const mobile=await makeContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),phone=await mobile.newPage();
  await phone.goto(base+"lessons/branch-next-pc/");await routeCheck(phone,"branch-next-pc","online phone",true);
  await startAction(phone,"debug");await expect(el(phone,"branch-diagram")).toBeVisible({timeout:90000});
  await phone.locator("#step").click();await expect(el(phone,"branch-outcome")).toHaveText("Observed fall-through path.",{timeout:90000});
  await setTheme(phone,"dark");await snapshot(phone,"online-phone-branch",{"actual outcome":"#branch-outcome","state":"#state-badge"});
  await phone.locator("#continue").click();await expect(el(phone,"branch-result-signed")).toHaveText("5",{timeout:90000});await finish(phone);await mobile.close();
  // Clean context downloads the actual published release, then uses the full merged regression journey offline.
  const context=await makeContext();const saved=await context.newPage();
  await saved.goto(base,{waitUntil:"domcontentloaded"});
  await el(saved,"app-status-open").click();await expect(el(saved,"download-update")).toBeEnabled({timeout:90000});
  await el(saved,"download-update").click();await expect(el(saved,"version-status")).toContainText("Downloaded and ready",{timeout:300000});
  results.savedStatus=await el(saved,"version-status").textContent();await capture(saved,"saved-release-ready");
  await el(saved,"app-status-close").click();await context.setOffline(true);
  const offlinePage=await context.newPage();
  await offlinePage.goto(base,{waitUntil:"domcontentloaded"});await expect(offlinePage.locator('meta[name="gpu-release"]')).toHaveAttribute("content",releaseId);
  const offlineManifest=await offlinePage.evaluate(()=>fetch("./release.json").then(r=>r.json()));
  assert.equal(offlineManifest.id,releaseId);assert.equal(offlineManifest.commit,commit);
  await write("offline-release.json",offlineManifest);
  results.offlineManifest={commit:offlineManifest.commit,id:offlineManifest.id};
  console.log("PASS verified saved release with Chromium network disabled and fresh page");
  await offlineJourney(offlinePage,context);
  await context.setOffline(false);await context.close();
  results.status="PASS";
} catch(error) {
  results.status="FAIL";results.error=String(error.stack??error);console.error(error);process.exitCode=1;
} finally {
  results.finished=new Date().toISOString();await write("observations.json",results);
  for(const c of contexts)await c.close().catch(()=>{});await browser?.close();
}

async function offlineJourney(page,context){
    const catalogue=await page.evaluate(()=>fetch("./course/catalog.json").then(r=>r.json()));
    expect(catalogue.slice(0,8).map(x=>x.id)).toEqual(sequence);
    expect(catalogue.length).toBe(82);
    await page.getByRole("link",{name:/Start the course/}).click();
    for(const id of sequence){
      await expect(page).toHaveURL(new RegExp(`/lessons/${id}/$`));
      await routeCheck(page,id,"offline");
      const toggle=await menu(page,id);await toggle.press("Escape");
      await next(page).click();
    }
    await expect(page).toHaveURL(/\/lessons\/read-bits\/$/);
    await expect(page.locator("#scratch-hex")).toHaveText("0x2A");
    await routeCheck(page,"read-bits","offline",true);
    await startAction(page,"debug");
    await expect(page.locator('[data-number-register="t2"] [data-read="hex"]')).toHaveText("0x000000000000003a",{timeout:90000});
    await snapshot(page,"offline-read-bits",{"t2":'[data-number-register="t2"] [data-read="hex"]'},true);
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/one-pattern-two-readings\/$/);
    await routeCheck(page,"one-pattern-two-readings","offline",true);
    await expect(page.locator("#scratch-hex")).toHaveText("0x05");
    await page.locator("#step").click();
    await expect(page.locator("#number-observation-status")).toContainText("Actual paused PC",{timeout:90000});
    for(const [reg,value] of [["t0","5"],["t1","-6"],["t2","-5"]]){
      await page.locator("#step").click();
      await expect(page.locator(`[data-number-register="${reg}"] [data-read="signed"]`)).toHaveText(value,{timeout:90000});
    }
    await snapshot(page,"offline-signed",{"t2 hex":'[data-number-register="t2"] [data-read="hex"]',"t2 signed":'[data-number-register="t2"] [data-read="signed"]'});
    await finish(page);
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/add-subtract\/$/);
    await routeCheck(page,"add-subtract","offline",true);
    await page.locator("#chapter-breakpoint").check();
    await page.locator("#debug").click();
    await expect(page.locator('[data-number-register="t2"] [data-read="hex"]')).toHaveText("0x000000000000000c",{timeout:90000});
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/carry-overflow\/$/);
    await routeCheck(page,"carry-overflow","offline",true);
    await page.locator("#chapter-breakpoint").check();
    await page.locator("#debug").click();
    await expect(page.locator('[data-number-register="t3"] [data-read="unsigned"]')).toHaveText("1",{timeout:90000});
    await expect(page.locator('[data-number-register="t4"] [data-read="unsigned"]')).toHaveText("0");
    await snapshot(page,"offline-carry",{"carry":'[data-number-register="t3"] [data-read="unsigned"]',"overflow":'[data-number-register="t4"] [data-read="unsigned"]'});
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    for (const [id,register,expected] of [["word-results","t2","0xffffffff80000000"],["change-selected-bits","t4","0x0000000000000091"],["shift-and-sign","t4","0xfffffffffffffffe"],["compare-same-bits","t2","0x0000000000000001"]]) {
      await next(page).click();
      await routeCheck(page,id,"offline",true);
      await page.locator("#chapter-breakpoint").check();
      await page.locator("#debug").click();
      await expect(page.locator(`[data-result-register="${register}"] [data-read="hex"]`)).toHaveText(expected,{timeout:90000});
      await page.locator("#continue").click();
      await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    }
    await next(page).click();await expect(page).toHaveURL(/\/lessons\/branch-next-pc\/$/);
    await routeCheck(page,"branch-next-pc","offline",true);
    await page.locator("#debug").click();await expect(page.locator("#branch-diagram")).toBeVisible({timeout:90000});
    await page.locator("#step").click();await expect(page.locator("#branch-outcome")).toHaveText("Observed fall-through path.",{timeout:90000});
    await snapshot(page,"offline-branch",{"outcome":"#branch-outcome","state":"#state-badge"},true);
    await page.locator("#continue").click();await expect(page.locator("#branch-result-signed")).toHaveText("5",{timeout:90000});
    await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    await next(page).click();await expect(page).toHaveURL(/\/lessons\/jump-next-pc\/$/);
    await routeCheck(page,"jump-next-pc","offline",true);
    await page.locator("#debug").click();await expect(page.locator("#arithmetic-step-rows tr")).toHaveCount(1,{timeout:90000});
    for(let i=0;i<5;i++){await page.locator("#step").click();await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:90000});}
    await expect(page.locator('[data-result-register="t2"] [data-read="signed"]')).toHaveText("10",{timeout:90000});
    await expect(page.locator("#arithmetic-step-rows tr")).toHaveCount(3);
    await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/loop-sum\/$/);
    await routeCheck(page,"loop-sum","offline",true);
    await page.locator("#debug").click();
    await expect(page.locator("#loop-counter")).toHaveText("1",{timeout:90000});
    await page.locator("#step").click();
    await expect(page.locator("#branch-outcome")).toHaveText("Observed fall-through path.",{timeout:90000});
    await page.locator("#continue").click();
    await expect(page.locator("#loop-counter")).toHaveText("2",{timeout:90000});
    await expect(page.locator("#loop-accumulator")).toHaveText("1");
    await snapshot(page,"offline-loop",{"counter":"#loop-counter","accumulator":"#loop-accumulator"},true);
    await page.locator("#stop").click();
    await expect(page.locator("#state-badge")).toHaveText("Stopped",{timeout:90000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/multiply-halves\/$/);
    await routeCheck(page,"multiply-halves","offline",true);
    await page.locator("#debug").click();
    await expect(page.locator("#multiply-evidence")).toBeVisible({timeout:90000});
    await page.locator("#step").click();
    await expect(page.locator('[data-product-half="mul"]').first()).toHaveText("0xfffffffffffffffa",{timeout:90000});
    await page.locator("#step").click();
    await expect(page.locator('[data-product-half="mulh"]')).toHaveText("0xffffffffffffffff",{timeout:90000});
    await snapshot(page,"offline-multiply",{"low":'[data-product-half="mul"]',"high":'[data-product-half="mulh"]'});
    await page.locator("#stop").click();
    await expect(page.locator("#state-badge")).toHaveText("Stopped",{timeout:90000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/divide-and-remainder\/$/);
    await routeCheck(page,"divide-and-remainder","offline",true);
    await page.locator("#debug").click();
    await expect(page.locator("#division-evidence")).toBeVisible({timeout:90000});
    await page.locator("#step").click();
    await expect(page.locator('[data-division-draft="explore"] [data-quotient-hex]').first()).toHaveText("0xfffffffffffffffe",{timeout:90000});
    await page.locator("#step").click();
    await expect(page.locator('[data-division-draft="explore"] [data-remainder-hex]').first()).toHaveText("0xffffffffffffffff",{timeout:90000});
    await snapshot(page,"offline-division",{"state":"#state-badge","quotient":'[data-division-draft="explore"] [data-quotient-hex]',"remainder":'[data-division-draft="explore"] [data-remainder-hex]'});
    await page.locator("#stop").click();
    await expect(page.locator("#state-badge")).toHaveText("Stopped",{timeout:90000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/decimal-digit-counter\/$/);
    await routeCheck(page,"decimal-digit-counter","offline",true);
    await expect(page.locator("#source")).toHaveValue(scaffold);
    await fillSource(page,alternative);
    await page.locator("#debug").click();
    await expect(page.locator('[data-result-register="t2"] [data-read="unsigned"]')).toHaveText("3",{timeout:90000});
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    await page.locator('[data-chapter-draft="exercise"]').first().click();
    await fillSource(page,withInput(broken,"0"));
    await page.locator("#debug").click();
    await expect(page.locator('[data-result-register="t2"] [data-read="unsigned"]')).toHaveText("0",{timeout:90000});
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    const repaired=withInput(broken.replace("    beq t1,x0,inspect_result\n",""),"0");
    await fillSource(page,repaired);
    await page.locator("#debug").click();
    await expect(page.locator('[data-result-register="t2"] [data-read="unsigned"]')).toHaveText("1",{timeout:90000});
    await expect(page.locator('[data-result-register="t0"] [data-read="unsigned"]')).toHaveText("0");
    await snapshot(page,"offline-digit-repaired",{"input":'[data-result-register="t0"] [data-read="unsigned"]',"count":'[data-result-register="t2"] [data-read="unsigned"]'},true);
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:90000});
    const downloaded=page.waitForEvent("download");
    await page.getByRole("button",{name:"Download code",exact:true}).click();
    const actualExport=await readFile(await (await downloaded).path(),"utf8");expect(actualExport).toBe(repaired);
    await writeFile(resolve(out,"exported-digit-repair.s"),actualExport);results.exportSha256=digest(Buffer.from(actualExport));
    await page.locator('[data-chapter-draft="explore"]').first().click();
    await expect(page.locator("#source")).toHaveValue(alternative);
    await page.locator("#lesson-complete").check();
    await expect(page.locator("#lesson-complete")).toBeChecked();
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/addition\/$/);
    console.log("PASS offline full Chapter I to II, real observations, independent repair/exact export, draft preservation, manual completion and next legacy route");

}
