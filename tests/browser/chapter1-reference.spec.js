// Copyright © 2026 Christopher Snow
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";
const solution = await readFile(new URL("../../content/opening/write-your-own-program-reference.s", import.meta.url), "utf8");
const routes = [
  ["meet-the-machine", "#step", 3, "t2", "7"],
  ["source-to-machine", "#step", 4, "t2", "4098"],
  ["program-structure", "#debug", 1, "a0", "15"],
  ["focus-on-instructions", "#step", 4, "t2", "4102"],
  ["write-your-own-program", "#run", 0, "t2", "21"],
];
const matrix = process.env.CHAPTER1_VIEWPORT_MATRIX === "1";
const viewports = matrix ? [[360,800],[768,1024],[1024,900],[1440,1000]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))) : [null];
for(const [route,action,steps,register,starterValue] of routes) for(const viewport of viewports) {
  test("Chapter I reference: "+route+(viewport?" "+viewport.width+" "+viewport.theme:""), async({page},info)=>{
    test.skip(matrix && info.project.name!=="desktop","Explicit evidence viewport");
    let value=starterValue;
    if(viewport) await page.setViewportSize({width:viewport.width,height:viewport.height});
    test.setTimeout(120000);
    await page.goto("/lessons/"+route+"/");
    if(viewport) await setTheme(page,viewport.theme);
    await page.evaluate(()=>window.scrollTo(0,0));
    const suffix=viewport?viewport.width+"-"+viewport.theme:info.project.name;
    const summary=page.locator("#chapter-live-step");
    await expect(page.locator("#workspace-tools-dock")).toBeHidden();
    await expect(summary).toBeHidden();
    await expect(page.locator(".source-fold-placeholder")).toHaveCount(0);
    const geometry = await page.evaluate(()=>{
      const e=document.querySelector("#source-editor").getBoundingClientRect();
      const a=document.querySelector(".build-toolbar").getBoundingClientRect();
      const header=document.querySelector(".editor-panel .panel-heading").getBoundingClientRect();
      const lines=[...document.querySelectorAll(".cm-content .cm-line")].filter(line=>{
        const r=line.getBoundingClientRect(); return line.textContent.trim() && r.top>=0 && r.bottom<=innerHeight && r.bottom<=e.bottom;
      }).length;
      return { gap:a.top-e.bottom,headerHeight:header.height, overflow:document.documentElement.scrollWidth-innerWidth, actionTop:a.top,editorHeight:e.height,headerBottom:header.bottom,lines };
    });
    expect(Math.abs(geometry.gap)).toBeLessThanOrEqual(12);
    expect(geometry.headerHeight).toBeLessThanOrEqual(56);
    expect(geometry.overflow).toBeLessThanOrEqual(0);
    if(viewport){
      expect(geometry.editorHeight).toBeLessThanOrEqual(361);
      expect(geometry.headerBottom).toBeLessThanOrEqual(viewport.height);
      // The independent exercise intentionally begins with an empty draft.
      if(route!=="write-your-own-program")expect(geometry.lines).toBeGreaterThanOrEqual(viewport.width===360?1:3);
    }
    await page.screenshot({path:".artifacts/ch1-"+route+"-"+suffix+"-initial.png"});
    if(route==="write-your-own-program") await fillSource(page,solution);
    else if(viewport){
      const original=await page.locator("#source").inputValue();
      const edits={
        "meet-the-machine":["t1, x0, 4","t1, x0, 9","12"],
        "source-to-machine":["t2, t1, 1","t2, t1, 2","4099"],
        "focus-on-instructions":["t1, x0, 5","t1, x0, 6","4103"],
        "program-structure":["Hello, RISC-V!","Assembly works!","16"],
      };
      const [from,to,expected]=edits[route];value=expected;
      expect(original).toContain(from);
      await fillSource(page,original.replace(from,to));
    }
    if(viewport)await page.screenshot({path:".artifacts/ch1-"+route+"-"+suffix+"-edit.png"});
    const beforeAction=await page.evaluate(()=>scrollY);
    await page.locator(action).click();
    await expect(summary).toBeVisible({timeout:45000});
    await expect(summary).toContainText("PC 0x");
    const stepScroll=[];
    for(let i=0;i<steps;i++){
      const prior=await summary.locator('[data-live-step="current"]').textContent();
      const before=await page.evaluate(()=>scrollY);
      await page.locator("#step").click();
      await expect(summary.locator('[data-live-step="current"]')).not.toHaveText(prior,{timeout:45000});
      await expect(page.locator("#state-badge")).toHaveText("Paused");
      stepScroll.push({before,after:await page.evaluate(()=>scrollY)});
    }
    await expect(summary).toContainText(register+" = "+value);
    if(route==="program-structure")await expect(summary).toContainText(viewport?"Actual output: Assembly works!":"Actual output: Hello, RISC-V!");
    else if(route==="write-your-own-program")await expect(summary).toContainText("Actual t2 = 21");
    else await expect(summary.locator('[data-live-step="destination"]')).toContainText(register+" ");
    await expect(page.locator("#workspace-tools-dock")).toBeHidden();
    const observed=await summary.innerText();
    const measured=await page.evaluate(()=>{
      const e=document.querySelector("#source-editor").getBoundingClientRect();
      const a=document.querySelector(".build-toolbar .primary").getBoundingClientRect();
      const r=document.querySelector("#chapter-live-step [data-live-step=destination]:not([hidden])")?.getBoundingClientRect()??document.querySelector("#chapter-live-step [data-live-step=current]").getBoundingClientRect();
      const toolbar=document.querySelector(".build-toolbar").getBoundingClientRect();
      const summary=document.querySelector("#chapter-live-step").getBoundingClientRect();
      return {width:innerWidth,height:innerHeight,action:[a.top,a.bottom],result:[r.top,r.bottom],sourceBottom:e.bottom,sourceVisible:Math.max(0,Math.min(e.bottom,innerHeight)-Math.max(e.top,0)),feedbackGap:summary.top-toolbar.bottom,sourceActionGap:toolbar.top-e.bottom,scrollY,overflow:document.documentElement.scrollWidth-innerWidth};
    });
    console.log(JSON.stringify({route,project:info.project.name,viewport,geometry,measured,beforeAction,stepScroll,observed}));
    expect(measured.overflow).toBeLessThanOrEqual(0);
    expect(Math.abs(measured.feedbackGap)).toBeLessThanOrEqual(16);
    expect(Math.abs(measured.sourceActionGap)).toBeLessThanOrEqual(16);
    // The action and latest actual reading remain in the viewport after a step.
    await expect.poll(async()=>page.evaluate(()=>{
      const a=document.querySelector(".build-toolbar .primary").getBoundingClientRect();
      const target=document.querySelector("#chapter-live-step [data-live-step=destination]:not([hidden])")??document.querySelector("#chapter-live-step [data-live-step=current]");
      const r=target.getBoundingClientRect(),next=document.querySelector("#chapter-live-step [data-live-step=current]").getBoundingClientRect();
      const e=document.querySelector("#source-editor").getBoundingClientRect();
      return a.top>=0&&a.bottom<=innerHeight&&r.top>=0&&r.bottom<=innerHeight&&next.top>=0&&next.bottom<=innerHeight&&Math.min(e.bottom,innerHeight)-Math.max(e.top,0)>=60;
    })).toBe(true);
    // One view while stepping: the machine listing sits with the source and
    // its live reading. Wide screens keep the current machine row in the same
    // viewport as the action; stacked viewports keep the listing directly
    // after the source panel, before the compact observation.
    if(route!=="program-structure"&&steps>0){
      if(!viewport||viewport.width>950){
        const beside=await page.evaluate(()=>{
          const panel=document.querySelector(".workspace > .editor-panel").getBoundingClientRect();
          const listing=document.querySelector(".workspace > :is(#instruction-state,#machine-state)").getBoundingClientRect();
          return Math.abs(listing.top-panel.top)<=1&&listing.left>=panel.right-1;
        });
        expect(beside).toBe(true);
        await expect.poll(async()=>page.evaluate(()=>{
          const row=document.querySelector("#instruction-listing .instruction-row[aria-current='step']")??document.querySelector("#machine-memory [aria-current='step']");
          if(!row)return false;
          const r=row.getBoundingClientRect();
          return r.top>=0&&r.bottom<=innerHeight;
        })).toBe(true);
      }else{
        const stacked=await page.evaluate(()=>{
          const listing=document.querySelector(".workspace > :is(#instruction-state,#machine-state)").getBoundingClientRect();
          const compact=document.querySelector(".workspace > .phone-observation").getBoundingClientRect();
          return listing.top<compact.top;
        });
        expect(stacked).toBe(true);
      }
    }
    await page.screenshot({path:".artifacts/ch1-"+route+"-"+suffix+"-result.png"});
    if(!viewport){
      await setTheme(page,"dark");
      await page.screenshot({path:".artifacts/ch1-"+route+"-"+suffix+"-dark.png"});
    }
    await page.locator("#stop").click();
    await expect(summary).toBeHidden();
  });
}
