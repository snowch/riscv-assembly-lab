// Copyright © 2026 Christopher Snow
import {startChapterActivity,chooseChapterBreakpoint} from "./chapter2-actions.js";
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource,openTools} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {alternative,broken,reference,scaffold,signed,withInput} from "../fixtures/digit-counter-cases.js";

const el=(page,id)=>page.locator("#"+id);
const reg=(page,name,reading="unsigned")=>page.locator(`[data-result-register="${name}"] [data-read="${reading}"]`);
const draft=(page,name)=>page.locator(`[data-chapter-draft="${name}"]`).first();
const pause={timeout:45000};
async function start(page){
  await startChapterActivity(page);
  await expect(el(page,"state-badge")).toHaveText("Paused",pause);
}
async function result(page,input,count){
  await expect(el(page,"arithmetic-result-heading")).toHaveText("Actual readings at inspect_result",pause);
  await expect(reg(page,"t0")).toHaveText(BigInt(input).toString(10));
  await expect(reg(page,"t2")).toHaveText(String(count));
}
async function finish(page){
  await el(page,"continue").press("Enter");
  await expect(el(page,"state-badge")).toHaveText("Finished",pause);
  await expect(el(page,"arithmetic-result")).toBeHidden();
}
async function capture(page,info,stage){
  if(info.project.name!=="desktop")return;
  for(const width of [360,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    for(const theme of ["light","dark"]){
      await setTheme(page,theme);
      const geometry=await page.evaluate(()=>{
        const box=s=>document.querySelector(s).getBoundingClientRect();
        const toolbar=box(".build-toolbar"),summary=box("#chapter-live-step"),result=box("#arithmetic-result-heading");
        const values=[...document.querySelectorAll("[data-result-register] [data-read=hex]")];
        return {overflow:document.documentElement.scrollWidth>innerWidth,
          readable:values.every(v=>!v.getClientRects().length||v.getBoundingClientRect().right<=v.parentElement.getBoundingClientRect().right),
          liveGap:summary.height?summary.top-toolbar.bottom:null,resultGap:result.height?result.top-toolbar.bottom:null};
      });
      console.log(`digit counter ${stage} ${width} ${theme} ${JSON.stringify(geometry)}`);
      expect(geometry.overflow).toBe(false);
      expect(geometry.readable).toBe(true);
      if(width<=768 && ["branch","result","repaired-max"].includes(stage)){
        const gap=geometry.liveGap;
        expect(gap).not.toBeNull();
        expect(gap).toBeGreaterThanOrEqual(0);
        expect(gap).toBeLessThanOrEqual(16);
      }
      await page.screenshot({path:`.artifacts/chapter2-digits-${stage}-${width}-${theme}.png`,fullPage:true});
    }
  }
}

test("independent editable scaffold, alternative loop, reference visits, separate blank draft and exact source export",async({page},info)=>{
  test.setTimeout(190000);
  await page.goto("/lessons/decimal-digit-counter/");
  await expect(el(page,"source")).toHaveValue(scaffold);
  await expect(el(page,"editor-context")).toHaveText("Your digit counter");
  await expect(el(page,"chapter-breakpoint")).toBeChecked();
  await expect(el(page,"focus-source")).toHaveAttribute("aria-pressed","false");
  await expect(page.locator(".reference-first-action")).toContainText("Initialize every algorithm register");
  const hints=page.locator(".algorithm-hints details");
  await expect(hints).toHaveCount(3);
  await capture(page,info,"scaffold");
  for(const hint of await hints.all()){
    await expect(hint).toHaveJSProperty("open",false);
    await hint.locator("summary").press("Enter");
    await expect(hint).toHaveJSProperty("open",true);
    await hint.locator("summary").press("Enter");
  }
  await expect(el(page,"source")).toHaveValue(scaffold);
  await start(page);
  await expect(el(page,"arithmetic-result-heading")).toHaveText("Actual readings at inspect_result");
  await expect(reg(page,"t0")).toHaveText("100");
  await expect(reg(page,"t2","hex")).toHaveText(/^0x[0-9a-f]{16}$/);
  await expect(el(page,"lesson-complete")).not.toBeChecked();
  await finish(page);

  await fillSource(page,alternative);
  await start(page);
  await result(page,"100",3);
  await expect(el(page,"arithmetic-active-source")).toContainText("inspect_result: addi a0,x0,0");
  await capture(page,info,"result");
  await finish(page);
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download code",exact:true}).click();
  const exported=await readFile(await(await download).path());
  expect(exported.toString()).toBe(alternative);

  await draft(page,"reference").press("Enter");
  await expect(el(page,"source")).toHaveValue(reference);
  await expect(el(page,"editor-context")).toHaveText("Reference solution");
  await expect(el(page,"chapter-start-breakpoint")).toBeChecked();
  await start(page);
  for(const [i,[copy,count]] of [[10,1],[1,2],[0,3]].entries()){
    await expect(el(page,"arithmetic-active-source")).toContainText("bne t1,x0,count_digits",pause);
    await expect(reg(page,"t0")).toHaveText("100");
    await expect(reg(page,"t1")).toHaveText(String(copy));
    await expect(reg(page,"t2")).toHaveText(String(count));
    if(i===0)await capture(page,info,"branch");
    await el(page,"continue").press("Enter");
    if(i<2)await expect(reg(page,"t2")).toHaveText(String(count+1),pause);
  }
  await result(page,"100",3);
  await finish(page);
  await draft(page,"blank").press("Enter");
  await expect(el(page,"source")).toHaveValue("");
  await draft(page,"explore").press("Enter");
  await expect(el(page,"source")).toHaveValue(alternative);
  await expect(el(page,"chapter-breakpoint")).toBeChecked();
  await el(page,"restore").click();
  await expect(el(page,"source")).toHaveValue(scaffold);
  await el(page,"restore").click();
  await expect(el(page,"source")).toHaveValue(alternative);
  await page.reload();
  await expect(el(page,"source")).toHaveValue(alternative);

  if(info.project.name==="desktop"){
    const project=await page.context().newPage();
    await project.goto("/playground/");
    await openTools(project,"projects");
    const actions=project.locator(".project-actions");
    if(!(await actions.evaluate(node=>node.open))) await actions.locator(":scope > summary").click();
    const pending=project.waitForEvent("filechooser");
    await project.locator("#import-file").click();
    await (await pending).setFiles({name:"digits.s",mimeType:"text/plain",buffer:exported});
    await expect(project.locator("#import-project-kind")).toHaveValue("program");
    await project.getByRole("button",{name:"Open imported project"}).click();
    await expect(el(project,"source")).toHaveValue(alternative);
    const line=alternative.split("\n").findIndex(text=>text.startsWith("inspect_result:"))+1;
    await project.locator(`[data-breakpoint-line="${line}"]`).click();
    await start(project);
    await openTools(project,"registers");
    await expect(el(project,"t2-decimal")).toHaveText("3");
    await expect(el(project,"t0-decimal")).toHaveText("100");
    await el(project,"continue").press("Enter");
    await expect(el(project,"state-badge")).toHaveText("Finished",pause);
    await project.close();
  }
});

test("actual zero boundary, unsigned high-bit failure, repair, and cancellation clear stale results",async({page},info)=>{
  test.setTimeout(180000);
  await page.goto("/lessons/decimal-digit-counter/");
  await draft(page,"exercise").press("Enter");
  await expect(el(page,"source")).toHaveValue(broken);
  await fillSource(page,withInput(broken,"0"));
  await start(page);
  await result(page,"0",0);
  await capture(page,info,"broken-zero");
  await finish(page);
  const repaired=broken.replace("    beq t1,x0,inspect_result\n","");
  for(const [input,expected] of [["0",1],["10",2],["0xffffffffffffffff",20]]){
    await fillSource(page,withInput(repaired,input));
    await start(page);
    await result(page,input,expected);
    if(input==="0xffffffffffffffff")await capture(page,info,"repaired-max");
    await finish(page);
  }
  await draft(page,"explore").press("Enter");
  await fillSource(page,withInput(signed,"0xffffffffffffffff"));
  await start(page);
  await expect(el(page,"arithmetic-result-heading")).toHaveText("Actual readings at inspect_result",pause);
  await expect(reg(page,"t0")).toHaveText("18446744073709551615");
  await expect(reg(page,"t2")).not.toHaveText("20");
  await finish(page);
  await fillSource(page,reference.replace("bne t1,x0,count_digits","jal x0,count_digits"));
  await startChapterActivity(page);
  await expect(el(page,"state-badge")).toHaveText("Running",pause);
  await el(page,"stop").click();
  await expect(el(page,"state-badge")).toHaveText("Stopped",pause);
  await expect(el(page,"arithmetic-result")).toBeHidden();
  await expect(reg(page,"t2")).toHaveText("—");
  await fillSource(page,reference);
  await start(page);
  await result(page,"100",3);
  await fillSource(page,withInput(reference,"10"));
  await expect(el(page,"arithmetic-result")).toBeHidden();
  await expect(reg(page,"t2")).toHaveText("—");
  await start(page);
  await result(page,"10",2);
  await finish(page);
});
