// Copyright © 2026 Christopher Snow
import { expect,test } from "@playwright/test";
import http from "node:http";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { setTheme } from "./theme-control.js";
import { fillSource } from "./editor-helpers.js";
import {chooseChapterBreakpoint,startChapterActivity} from "./chapter2-actions.js";
import { alternative,broken,scaffold,withInput } from "../fixtures/digit-counter-cases.js";

const chapter="Chapter 1 — Meet the machine";
const sequence=[
  "hello-world","meet-the-machine","source-to-machine","program-structure",
  "add-inside-processor","focus-on-instructions","write-your-own-program","take-program-outside",
];
const next=page=>page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/});
const marks=page=>page.locator("#course-navigation [data-completion]");
async function assertCatalogueInventory(page) {
  const catalogue=await page.evaluate(()=>fetch("./course/catalog.json").then(r=>r.json()));
  expect(catalogue).toHaveLength(118);
  expect(catalogue.filter(item=>item.optional===true)).toHaveLength(9);
  expect(catalogue.filter(item=>item.optional!==true)).toHaveLength(109);
}
async function menu(page,id) {
  const toggle=page.locator("#course-toggle"), panel=page.locator("#course-navigation");
  await expect(toggle).toBeVisible();
  await expect(toggle).toBeEnabled();
  await expect(panel).toBeHidden();
  await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText(chapter);
  await expect(page.locator("#course-row-progress")).toHaveCount(0);
  await toggle.press("Enter");
  await expect(panel).toBeVisible();
  await expect(panel.locator('.chapter-menu-group[data-course-module="chapter-1"]')).toHaveJSProperty("open",true);
  await expect(panel.locator(".course-menu-legacy")).toHaveCount(0);
  await expect(panel.locator('.chapter-menu-group[data-course-module="chapter-1"] a')).toHaveCount(8);
  const labels=await panel.locator('.chapter-menu-group[data-course-module="chapter-1"] a').allTextContents();
  expect(labels.map(text=>text.split(" — ")[0])).toEqual(sequence.map((_,index)=>`1.${index+1}`));
  await expect(page.locator("h1")).toHaveText(labels[sequence.indexOf(id)]);
  await expect(panel.locator('a[aria-current="page"]')).toHaveAttribute("href",`../${id}/`);
  await expect(marks(page)).toHaveCount(118);
  return toggle;
}
async function capture(page,moment,selector) {
  for(const width of [360,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    for(const theme of ["light","dark"]){
      await setTheme(page,theme);
      await page.locator(selector).scrollIntoViewIfNeeded();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      expect(await page.locator(selector).evaluate(node=>{
        const b=node.getBoundingClientRect();
        return b.left>=0 && b.right<=innerWidth;
      })).toBe(true);
      await page.screenshot({path:`.artifacts/chapter-navigation-${moment}-${width}-${theme}.png`,fullPage:true});
    }
  }
}
test("Start follows all eight opening lessons, with the same compact menu and completion state",async({page},info)=>{
  test.setTimeout(140000);
  await page.goto("/");
  await assertCatalogueInventory(page);
  await expect(page.locator("#course-progress")).toHaveText("109 lessons · 0 marked complete in this browser. Optional Chapter XIII: 9 lessons · 0 marked complete.");
  await page.locator("#course-contents > summary").click();
  await page.locator("#chapter-1 > summary").click();
  await expect(page.locator("#chapter-1 li")).toHaveCount(8);
  const chapterPaths=await page.locator("#chapter-1 a").evaluateAll(links=>links.map(link=>link.getAttribute("href")));
  expect(chapterPaths).toEqual(sequence.map(id=>`./lessons/${id}/`));
  await expect(page.locator("#fundamentals")).toHaveCount(0);
  if(info.project.name==="desktop")await capture(page,"overview","#chapter-1");
  await page.getByRole("link",{name:/Start the course/}).click();
  for(const [index,id] of sequence.entries()){
    await expect(page).toHaveURL(new RegExp(`/lessons/${id}/$`));
    const toggle=await menu(page,id);
    if(index===0){
      await expect(page.locator("#run")).toBeEnabled();
      await toggle.press("Escape");
      await expect(page.locator("#course-navigation")).toBeHidden();
      const starter=await page.locator("#source").inputValue();
      await fillSource(page,starter.replace("Hello, RISC-V!","Assembly works!"));
      await page.locator("#run").click();
      await expect(page.locator("#opening-check-status")).toContainText("Practical check complete",{timeout:45000});
      await toggle.press("Enter");
      await expect(page.locator('#course-navigation [data-completion="hello-world"]')).toBeVisible();
    }else{
      const previous=page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Previous lesson/});
      await expect(previous).toHaveAttribute("href",`../${sequence[index-1]}/`);
      await expect(page.locator('#course-navigation [data-completion="hello-world"]')).toBeVisible();
      if(index===1) {
        await toggle.press("Escape");
        await page.locator("#lesson-complete").check();
        await toggle.press("Enter");
        await expect(page.locator('#course-navigation [data-completion="meet-the-machine"]')).toBeVisible();
      }
      if(index===2 && info.project.name==="desktop") await capture(page,"menu","#course-navigation");
    }
    await toggle.press("Escape");
    await expect(toggle).toBeFocused();
    await expect(page.locator("#course-navigation")).toBeHidden();
    await expect(next(page)).toHaveAttribute("href",`../${sequence[index+1]??"read-bits"}/`);
    await next(page).click();
  }
  await expect(page).toHaveURL(/\/lessons\/read-bits\/$/);
  await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 2 — Integer assembly");
  await page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Previous lesson/}).click();
  await page.locator(".lesson-breadcrumbs li a").click();
  await expect(page).toHaveURL(/\/#chapter-1$/);
  await expect(page.locator("#course-contents")).toHaveJSProperty("open",true);
  await expect(page.locator("#chapter-1")).toHaveJSProperty("open",true);
  await expect(page.locator("#course-progress")).toHaveText("109 lessons · 2 marked complete in this browser. Optional Chapter XIII: 9 lessons · 0 marked complete.");
});
test("progress counts only catalogue IDs and refreshes across tabs",async({page,context})=>{
  await page.goto("/");
  await assertCatalogueInventory(page);
  await page.evaluate(()=>localStorage.setItem("riscv-assembly-lab:complete:v1",JSON.stringify(["add-subtract","retired-route"])));
  await page.reload();
  await expect(page.locator("#course-progress")).toHaveText("109 lessons · 1 marked complete in this browser. Optional Chapter XIII: 9 lessons · 0 marked complete.");
  const tab=await context.newPage();
  await tab.goto("/lessons/take-program-outside/");
  await tab.locator("#lesson-complete").check();
  await expect(page.locator("#course-progress")).toHaveText("109 lessons · 2 marked complete in this browser. Optional Chapter XIII: 9 lessons · 0 marked complete.");
  const toggle=await menu(tab,"take-program-outside");
  await expect(tab.locator('#course-navigation [data-completion="take-program-outside"]')).toBeVisible();
  await toggle.press("Escape");
  await tab.locator("#lesson-complete").uncheck();
  await expect(page.locator("#course-progress")).toHaveText("109 lessons · 1 marked complete in this browser. Optional Chapter XIII: 9 lessons · 0 marked complete.");
  expect(await tab.evaluate(()=>JSON.parse(localStorage.getItem("riscv-assembly-lab:complete:v1")))).toContain("retired-route");
  await tab.close();
});
test("tab-only completion marks remain visible in the same menu when persistence fails",async({page})=>{
  await page.addInitScript(()=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==="riscv-assembly-lab:complete:v1")throw new DOMException("Blocked","QuotaExceededError");
      return original.call(this,key,value);
    };
  });
  await page.goto("/lessons/take-program-outside/");
  await page.locator("#lesson-complete").check();
  await expect(page.locator("#transfer-completion-status")).toContainText("tab-only");
  const toggle=await menu(page,"take-program-outside");
  await expect(page.locator('#course-navigation [data-completion="take-program-outside"]')).toBeVisible();
  await toggle.press("Escape");
  await page.locator("#lesson-complete").uncheck();
  await toggle.press("Enter");
  await expect(page.locator('#course-navigation [data-completion="take-program-outside"]')).toBeHidden();
});
test("the saved release keeps the canonical chapter, navigation, and catalogue available offline",async({page,context},info)=>{
  test.skip(info.project.name!=="desktop","One portable release covers these static routes.");
  // This single offline journey visits every canonical chapter and runs
  // actual guest programs. CI runners can take over four minutes for the
  // full tour; keep the individual action/assertion timeouts unchanged.
  test.setTimeout(480000);
  page.setDefaultTimeout(15000);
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
  try{
    await page.goto(base+"/");
    await page.locator("#app-status-open").click();
    await page.locator("#download-update").click();
    await expect(page.locator("#version-status")).toContainText("Downloaded and ready",{timeout:120000});
    await context.setOffline(true);
    console.log("OFFLINE_JOURNEY downloaded and disconnected");
    await page.goto(base+"/");
    const catalogue=await page.evaluate(()=>fetch("./course/catalog.json").then(r=>r.json()));
    expect(catalogue.slice(0,8).map(x=>x.id)).toEqual(sequence);
    expect(catalogue.length).toBe(118);
    await page.getByRole("link",{name:/Start the course/}).click();
    for(const id of sequence){
      await expect(page).toHaveURL(new RegExp(`/lessons/${id}/$`));
      const toggle=await menu(page,id);await toggle.press("Escape");
      console.log("OFFLINE_JOURNEY opening",id);
      await next(page).click();
    }
    await expect(page).toHaveURL(/\/lessons\/read-bits\/$/);
    console.log("OFFLINE_JOURNEY", "read-bits");
    await expect(page.locator("#scratch-hex")).toHaveText("0x2A");
    await page.locator("#run").click();
    await expect(page.locator("#runner-intro")).toBeVisible();
    await page.locator("#runner-intro [data-continue]").click();
    await expect(page.locator('[data-number-register="t2"] [data-read="hex"]')).toHaveText("0x000000000000003a",{timeout:45000});
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/one-pattern-two-readings\/$/);
    console.log("OFFLINE_JOURNEY", "one-pattern-two-readings");
    await expect(page.locator("#scratch-hex")).toHaveText("0x05");
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/add-subtract\/$/);
    console.log("OFFLINE_JOURNEY", "add-subtract");
    await chooseChapterBreakpoint(page,"chapter-breakpoint");
    console.log("OFFLINE_JOURNEY selected result breakpoint",await page.locator("#chapter-breakpoint").isChecked());
    await startChapterActivity(page);
    console.log("OFFLINE_JOURNEY clicked start",await page.locator("#state-badge").textContent());
    await expect(page.locator('[data-number-register="t2"] [data-read="hex"]')).toHaveText("0x000000000000000c",{timeout:45000});
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/carry-overflow\/$/);
    console.log("OFFLINE_JOURNEY", "carry-overflow");
    await chooseChapterBreakpoint(page,"chapter-breakpoint");
    console.log("OFFLINE_JOURNEY selected result breakpoint",await page.locator("#chapter-breakpoint").isChecked());
    await startChapterActivity(page);
    console.log("OFFLINE_JOURNEY clicked start",await page.locator("#state-badge").textContent());
    await expect(page.locator('[data-number-register="t3"] [data-read="unsigned"]')).toHaveText("1",{timeout:45000});
    await expect(page.locator('[data-number-register="t4"] [data-read="unsigned"]')).toHaveText("0");
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    for (const [id,register,expected] of [["word-results","t2","0xffffffff80000000"],["change-selected-bits","t4","0x0000000000000091"],["shift-and-sign","t4","0xfffffffffffffffe"],["compare-same-bits","t2","0x0000000000000001"]]) {
      await next(page).click();
      await expect(page).toHaveURL(new RegExp(`/lessons/${id}/$`));
      console.log("OFFLINE_JOURNEY",id);
      await chooseChapterBreakpoint(page,"chapter-breakpoint");
      await startChapterActivity(page);
      await expect(page.locator(`[data-result-register="${register}"] [data-read="hex"]`)).toHaveText(expected,{timeout:45000});
      await page.locator("#continue").click();
      await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    }
    await next(page).click();await expect(page).toHaveURL(/\/lessons\/branch-next-pc\/$/);
    console.log("OFFLINE_JOURNEY", "branch-next-pc");
    await startChapterActivity(page);await expect(page.locator("#branch-diagram")).toBeVisible({timeout:45000});
    await page.locator("#step").click();await expect(page.locator("#branch-outcome")).toHaveText("Observed fall-through path.",{timeout:45000});
    await page.locator("#continue").click();await expect(page.locator("#branch-result-signed")).toHaveText("5",{timeout:45000});
    await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    await next(page).click();await expect(page).toHaveURL(/\/lessons\/jump-next-pc\/$/);
    console.log("OFFLINE_JOURNEY", "jump-next-pc");
    await startChapterActivity(page);await expect(page.locator("#arithmetic-step-rows tr")).toHaveCount(1,{timeout:45000});
    for(let i=0;i<5;i++){await page.locator("#step").click();await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:45000});}
    await expect(page.locator('[data-result-register="t2"] [data-read="signed"]')).toHaveText("10",{timeout:45000});
    await expect(page.locator("#arithmetic-step-rows tr")).toHaveCount(3);
    await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/loop-sum\/$/);
    console.log("OFFLINE_JOURNEY", "loop-sum");
    await startChapterActivity(page);
    await expect(page.locator("#loop-counter")).toHaveText("1",{timeout:45000});
    await page.locator("#step").click();
    await expect(page.locator("#branch-outcome")).toHaveText("Observed fall-through path.",{timeout:45000});
    await page.locator("#continue").click();
    await expect(page.locator("#loop-counter")).toHaveText("2",{timeout:45000});
    await expect(page.locator("#loop-accumulator")).toHaveText("1");
    await page.locator("#stop").click();
    await expect(page.locator("#state-badge")).toHaveText("Stopped",{timeout:45000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/multiply-halves\/$/);
    console.log("OFFLINE_JOURNEY", "multiply-halves");
    await startChapterActivity(page);
    await expect(page.locator("#multiply-evidence")).toBeVisible({timeout:45000});
    await page.locator("#step").click();
    await expect(page.locator('[data-product-half="mul"]').first()).toHaveText("0xfffffffffffffffa",{timeout:45000});
    await page.locator("#step").click();
    await expect(page.locator('[data-product-half="mulh"]')).toHaveText("0xffffffffffffffff",{timeout:45000});
    await page.locator("#stop").click();
    await expect(page.locator("#state-badge")).toHaveText("Stopped",{timeout:45000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/divide-and-remainder\/$/);
    console.log("OFFLINE_JOURNEY", "divide-and-remainder");
    await startChapterActivity(page);
    await expect(page.locator("#division-evidence")).toBeVisible({timeout:45000});
    await page.locator("#step").click();
    await expect(page.locator('[data-division-draft="explore"] [data-quotient-hex]').first()).toHaveText("0xfffffffffffffffe",{timeout:45000});
    await page.locator("#step").click();
    await expect(page.locator('[data-division-draft="explore"] [data-remainder-hex]').first()).toHaveText("0xffffffffffffffff",{timeout:45000});
    await page.locator("#stop").click();
    await expect(page.locator("#state-badge")).toHaveText("Stopped",{timeout:45000});
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/decimal-digit-counter\/$/);
    console.log("OFFLINE_JOURNEY", "decimal-digit-counter");
    await expect(page.locator("#source")).toHaveValue(scaffold);
    await fillSource(page,alternative);
    await page.getByRole("button",{name:"Run to result",exact:true}).click();
    await expect(page.locator('[data-result-register="t2"] [data-read="unsigned"]')).toHaveText("3",{timeout:45000});
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    await page.locator('[data-chapter-draft="exercise"]').first().click();
    await fillSource(page,withInput(broken,"0"));
    await page.getByRole("button",{name:"Run to result",exact:true}).click();
    await expect(page.locator('[data-result-register="t2"] [data-read="unsigned"]')).toHaveText("0",{timeout:45000});
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    const repaired=withInput(broken.replace("    beq t1,x0,inspect_result\n",""),"0");
    await fillSource(page,repaired);
    await page.getByRole("button",{name:"Run to result",exact:true}).click();
    await expect(page.locator('[data-result-register="t2"] [data-read="unsigned"]')).toHaveText("1",{timeout:45000});
    await expect(page.locator('[data-result-register="t0"] [data-read="unsigned"]')).toHaveText("0");
    await page.locator("#continue").click();
    await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:45000});
    const downloaded=page.waitForEvent("download");
    await page.getByRole("button",{name:"Download code",exact:true}).click();
    expect(await readFile(await (await downloaded).path(),"utf8")).toBe(repaired);
    await page.locator('[data-chapter-draft="explore"]').first().click();
    await expect(page.locator("#source")).toHaveValue(alternative);
    await page.locator("#lesson-complete").check();
    await expect(page.locator("#lesson-complete")).toBeChecked();
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/read-add-bits\/$/);
    await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 3 — Instruction encoding and processor");
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/read-immediate-offsets\/$/);
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/read-pc-relative-offsets\/$/);
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/read-upper-immediates\/$/);
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/pseudo-instructions-and-linking\/$/);
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/fetch-to-next-pc\/$/);
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/single-cycle-datapath\/$/);
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/multi-cycle-execution\/$/);
    await next(page).click();
    await expect(page).toHaveURL(/\/lessons\/independent-loop-decode\/$/);
    // Walk the canonical Chapter IV after the accepted Chapter III predecessor.
    const chapterFour=["addresses-and-values","load-store-eight-bytes","memory-widths-and-endian","alignment-and-target-behavior","array-indexing","pointer-reversal","bounded-strings","record-layout","array-string-library"];
    for(const id of chapterFour){
      await next(page).click();
      await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.locator("#source")).not.toHaveValue("");
      console.log("OFFLINE_JOURNEY",id);
    }
    const chapterFive=["leaf-call","argument-return-convention","stack-frame","nested-call-repair","stack-arguments-recursion","c-assembly-interoperability","aggregate-layout-abi","stats-library"];
    for(const id of chapterFive){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.locator("#source")).not.toHaveValue("");
      console.log("OFFLINE_JOURNEY",id);
    }
    // Follow the newly integrated canonical Chapter VI before the still-active
    // earlier modules. Continue onto the first remaining active earlier route.
    const chapterSix=["directives-sections-symbols","object-unresolved-symbols","pc-relative-relocations","linker-relaxation","elf-headers-segments","linker-scripts-placement","mixed-project-repair","rebuild-exported-source"];
    for(const id of chapterSix){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.locator("#source")).not.toHaveValue("");
      await expect(page.locator("#project-file-picker")).toBeVisible();
      console.log("OFFLINE_JOURNEY",id);
    }
    const chapterSeven=["clock-latency-throughput","five-stage-pipeline","data-hazards-forwarding","control-hazards-flush","branch-prediction-model","memory-hierarchy-locality","cache-mapping-lru","cache-write-policies","sequential-strided-arrays","superscalar-renaming-ooo","integrated-performance-comparison"];
    for(const id of chapterSeven){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.locator(".performance-model").first()).toBeVisible();
      if(["branch-prediction-model","memory-hierarchy-locality","cache-mapping-lru","cache-write-policies"].includes(id)){
        await expect(page.locator("#run")).toBeEnabled();await expect(page.locator("#source")).not.toHaveValue("");
      }else await expect(page.locator("#source")).not.toHaveValue("");
      console.log("OFFLINE_JOURNEY",id);
    }
    const chapterEight=["read-binary32","precision-binary64-rounding","fp-load-store","fp-arithmetic-rounding","hard-float-call","numerical-calibration"];
    for(const [i,id] of chapterEight.entries()){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      if(i<2){await expect(page.locator(".floating-model").first()).toBeVisible();await expect(page.locator("#source")).not.toHaveValue("");await expect(page.locator("#run")).toBeEnabled();}
      else await expect(page.locator("#source")).not.toHaveValue("");
      console.log("OFFLINE_JOURNEY",id);
    }
    // Canonical IX follows VIII: one real browser C exercise and five
    // explicitly external-only complete source activities. The dedicated IX
    // offline suites already exercise the real core and external draft/export.
    // This cumulative journey verifies that the installed release preserves
    // every route, the correct execution affordance, and the legacy boundary.
    const chapterNine=["compressed-mixed-width","zbb-bit-operations","vector-length","vector-load-add-store","vector-mask-strip-mining","scalar-vector-add"];
    expect(catalogue.filter(l=>l.module==="chapter-9").map(l=>l.id)).toEqual(chapterNine);
    for(const [i,id] of chapterNine.entries()){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 9 — ISA extensions");
      expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
      if(i===0){
        await expect(page.locator("#source")).toHaveValue(/c\.li t0,7/);
        await expect(page.locator("#debug")).toBeEnabled();
      }else{
        await expect(page.locator(".external-target")).toContainText("There is no browser Run");
        await expect(page.locator("#external-source")).toHaveValue(/li a7,93/);
        await expect(page.locator("#external-download")).toBeEnabled();
        await expect(page.locator("#run,#debug,#step")).toHaveCount(0);
        expect(page.workers()).toHaveLength(0);
      }
      console.log("OFFLINE_JOURNEY",id);
    }
    const chapterTen=["two-harts-shared-word","reservation-retry","atomic-add","lock-acquire-release","rvwmo-message-passing","coherence-consistency","fence-i-local","shared-counter-repair"];
    expect(catalogue.filter(l=>l.module==="chapter-10").map(l=>l.id)).toEqual(chapterTen);
    for(const [i,id] of chapterTen.entries()){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 10 — Harts and atomics");
      expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
      if(i===5){await expect(page.locator("#ordering-model")).toBeVisible();await expect(page.locator("#run")).toBeEnabled();}
      else if(i===4){await expect(page.locator("#ordering-model")).toBeVisible();await expect(page.locator("#run")).toBeEnabled();}
      else{await expect(page.locator("#source")).toHaveValue(/\.option norvc/);await expect(page.locator("#run")).toBeEnabled();}
      console.log("OFFLINE_JOURNEY",id);
    }
    const chapterEleven=["privilege-csr","elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch","sv39-page-walk","guard-page-fault","tlb-sfence","ascii-uppercase"];
    expect(catalogue.filter(l=>l.module==="chapter-11").map(l=>l.id)).toEqual(chapterEleven);
    for(const [i,id] of chapterEleven.entries()){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 11 — Operating systems");
      expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
      if([5,7].includes(i)){await expect(page.locator("#run")).toBeEnabled();await expect(page.locator("#source")).not.toHaveValue("");}
      else{await expect(page.locator("#source")).toHaveValue(/\.option norvc/);await expect(page.locator("#run")).toBeEnabled();}
      console.log("OFFLINE_JOURNEY",id);
    }
    const chapterTwelve=["boot-print","startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"];
    expect(catalogue.filter(l=>l.module==="chapter-12").map(l=>l.id)).toEqual(chapterTwelve);
    for(const id of chapterTwelve){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 12 — Bare-metal boot and I/O");
      expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
      await expect(page.locator("#source")).toHaveValue(/\.option norvc/);
      await expect(page.locator("#run")).toBeEnabled();
      await expect(page.locator("#project-file-picker option")).toHaveCount(2);
      console.log("OFFLINE_JOURNEY",id);
    }
    const chapterThirteen=["board-led","rv32-sum","gpio-blink","button-polling","peripheral-call","timer-blink","button-irq","combined-events","multicore-counter"];
    expect(catalogue.filter(l=>l.module==="chapter-13").map(l=>l.id)).toEqual(chapterThirteen);
    expect(catalogue.filter(l=>l.module==="chapter-13").every(l=>l.optional===true)).toBe(true);
    for(const [i,id] of chapterThirteen.entries()){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 13 — Optional Pico 2");
      expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
      await expect(page.locator("#source")).toHaveValue(/#include/);
      await expect(page.locator("#project-file-picker option")).toHaveCount(i===0?4:5);
      await expect(page.locator("#download")).toBeEnabled();
      await expect(page.locator("#run,#debug,#step,#project-link,#project-assemble")).toHaveCount(0);
      console.log("OFFLINE_JOURNEY optional host",id);
    }
    const chapterFourteen=["array-statistics","separate-caller","debug-statistics","decode-trace","performance-explanation","port-statistics"];
    expect(catalogue.filter(l=>l.module==="chapter-14").map(l=>l.id)).toEqual(chapterFourteen);
    for(const id of chapterFourteen){
      await next(page).click();await expect(page).toHaveURL(new RegExp("/lessons/"+id+"/$"));
      await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 14 — Mastery assessments");
      expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
      await expect(page.locator("#project-link")).toBeEnabled();
      if(id==="port-statistics"){
        await expect(page.locator("#source")).toHaveValue("");
        await expect(page.locator("#run")).toBeDisabled();
        await expect(page.locator("#port-run-availability")).toContainText("build/export-only");
      }else if(id==="array-statistics")await expect(page.locator("#source")).toHaveValue("");
      console.log("OFFLINE_JOURNEY assessment",id);
    }
    await expect(next(page)).toHaveCount(0);
    await page.goto(base+"/playground/#optional-record-transfer");
    await expect(page.locator("#optional-record-transfer")).toBeVisible();
    await page.goto(base+"/using-the-workbench/#optional-baremetal-readings");
    await expect(page.locator("#optional-baremetal-readings")).toBeVisible();
    await expect(page.locator("#arm-comparison")).toHaveCount(1);
    expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  }finally{
    // A test timeout may have closed the browser context already; still tear
    // down the server without masking the original action error.
    await context.setOffline(false).catch(error=>{
      if (!context.browser()?.isConnected()) return;
      throw error;
    });
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
});
