// Copyright © 2026 Christopher Snow
import {startChapterActivity,chooseChapterBreakpoint} from "./chapter2-actions.js";
import { expect, test } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";

const el = (page,id) => page.locator("#"+id);
const pairs = page => page.locator("[data-division-draft]:not([hidden]) li");
const value = (page,index,kind) => pairs(page).nth(index).locator(`[data-${kind}-hex]`);
const relation = (page,index) => pairs(page).nth(index).locator("[data-division-relation]");
const result = (page,reg) => page.locator(`[data-result-register="${reg}"] [data-read="hex"]`);
const link = page => el(page,"chapter-live-step").getByRole("link",{name:"View quotient and remainder pairs"});
const hex = n => "0x"+BigInt.asUintN(64,BigInt(n)).toString(16).padStart(16,"0");
const inputs = (source,a,b) => source.replace(/li t0,[^\n]+/,"li t0,"+a).replace(/li t1,[^\n]+/,"li t1,"+b);
const timeout = {timeout:45000};

async function start(page) {
  await startChapterActivity(page);
  await expect(el(page,"state-badge")).toHaveText("Paused",timeout);
}
async function step(page) {
  await el(page,"step").press("Enter");
  await expect(el(page,"state-badge")).toHaveText("Paused",timeout);
  await expect(el(page,"step")).toBeFocused();
}
async function finish(page) {
  await el(page,"continue").press("Enter");
  await expect(el(page,"state-badge")).toHaveText("Finished",timeout);
  await expect(el(page,"division-evidence")).toBeHidden();
}
async function capture(page,info,stage) {
  if(info.project.name!=="desktop") return;
  for(const width of [360,768,1024,1440]) {
    await page.setViewportSize({width,height:1000});
    for(const theme of ["light","dark"]) {
      await setTheme(page,theme);
      const geometry=await page.evaluate(()=>{
        const box=selector=>document.querySelector(selector).getBoundingClientRect();
        const toolbar=box(".build-toolbar"), live=box("#chapter-live-step"), detail=box("#division-evidence-heading"), result=box("#arithmetic-result-heading");
        const values=[...document.querySelectorAll("[data-quotient-hex],[data-remainder-hex],.division-cases td code")];
        const unreadable=values.filter(value=>{
          const rects=value.getClientRects();
          return rects.length && (rects.length!==1 || value.getBoundingClientRect().right>value.parentElement.getBoundingClientRect().right);
        }).map(value=>value.textContent);
        return {overflow:document.documentElement.scrollWidth>innerWidth,unreadable,
          detailFirst:!result.height || detail.bottom<result.top,liveGap:live.height?live.top-toolbar.bottom:null};
      });
      console.log(`division ${stage} ${width} ${theme} ${JSON.stringify(geometry)}`);
      expect(geometry.overflow).toBe(false);
      expect(geometry.unreadable).toEqual([]);
      expect(geometry.detailFirst).toBe(true);
      if(width<=768) {
        expect(geometry.liveGap).not.toBeNull();
        expect(geometry.liveGap).toBeGreaterThanOrEqual(0);
        expect(geometry.liveGap).toBeLessThanOrEqual(16);
      }
      await page.screenshot({path:`.artifacts/chapter2-division-${stage}-${width}-${theme}.png`,fullPage:true});
    }
  }
}

test("2.13 actual quotient/remainder pairs, exceptional vectors and current observations",async({page},info)=>{
  test.setTimeout(200000);
  await page.goto("/lessons/divide-and-remainder/");
  const starter=await el(page,"source").inputValue();
  await expect(el(page,"focus-source")).toHaveAttribute("aria-pressed","false");
  await expect(el(page,"chapter-start-breakpoint")).toBeChecked();
  await start(page);
  await expect(pairs(page)).toHaveCount(4);
  await expect(value(page,0,"quotient")).toHaveText("—");
  await capture(page,info,"before");
  const expected=[-2n,-1n,0x5555555555555553n,0n,-2n,-1n,0x55555553n,0n];
  for(const [i,result] of expected.entries()) {
    await step(page);
    await expect(value(page,Math.floor(i/2),i%2?"remainder":"quotient")).toHaveText(hex(result));
    if(i===0) await expect(value(page,0,"remainder")).toHaveText("—");
    if(i===1) {
      await expect(relation(page,0)).toHaveText("-7 = (-2) × (3) + (-1). The relation balances.");
      await capture(page,info,"signed-pair");
    }
  }
  await expect(el(page,"division-evidence-status")).toContainText("Actual registers at inspect_result");
  await expect(result(page,"a2")).toHaveText(hex(0x55555553n));
  await expect(pairs(page).nth(3).locator("[data-quotient-decimal]")).toHaveText("Unsigned low 32 bits: 1431655763");
  await capture(page,info,"result");
  if(info.project.name==="phone") {
    await link(page).press("Enter");
    await expect(el(page,"division-evidence")).toBeFocused();
    await expect(el(page,"division-evidence-heading")).toBeInViewport();
  }
  await finish(page);

  await chooseChapterBreakpoint(page,"chapter-breakpoint");
  await fillSource(page,inputs(starter,"7","0"));
  await start(page);
  for(let i=0;i<4;i++) {
    await expect(value(page,i,"quotient")).toHaveText(hex(-1n));
    await expect(value(page,i,"remainder")).toHaveText(hex(7n));
    await expect(relation(page,i)).toContainText("Zero divisor");
  }
  await expect(pairs(page).nth(3).locator("[data-quotient-decimal]")).toHaveText("Unsigned low 32 bits: 4294967295");
  await capture(page,info,"zero-divisor");
  await finish(page);

  await fillSource(page,inputs(starter,"0x0000000080000000","0x00000000ffffffff"));
  await start(page);
  await expect(value(page,2,"quotient")).toHaveText(hex(-2147483648n));
  await expect(relation(page,2)).toContainText("Signed minimum");
  await expect(value(page,3,"remainder")).toHaveText(hex(-2147483648n));
  await expect(pairs(page).nth(3).locator("[data-remainder-decimal]")).toHaveText("Unsigned low 32 bits: 2147483648");
  await capture(page,info,"word-minimum");
  await finish(page);

  await chooseChapterBreakpoint(page,"chapter-start-breakpoint");
  await fillSource(page,starter);
  await start(page);
  await step(page);
  await expect(value(page,0,"quotient")).toHaveText(hex(-2n));
  await el(page,"stop").press("Enter");
  await expect(el(page,"state-badge")).toHaveText("Stopped",timeout);
  await expect(el(page,"division-evidence")).toBeHidden();
  await expect(value(page,0,"quotient")).toHaveText("—");
  await start(page);
  await step(page);
  await fillSource(page,inputs(starter,"7","-3"));
  await expect(el(page,"division-evidence")).toBeHidden();
  await expect(value(page,0,"quotient")).toHaveText("—");
});

test("2.13 independent exercise compares actual signed and unsigned word register values",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/lessons/divide-and-remainder/");
  const starter=await el(page,"source").inputValue();
  await page.locator('[data-chapter-draft="exercise"]').first().press("Enter");
  const wrong=await el(page,"source").inputValue();
  await expect(el(page,"chapter-breakpoint")).toBeChecked();
  await fillSource(page,inputs(wrong,"-11","4"));
  await start(page);
  await expect(pairs(page)).toHaveCount(2);
  await expect(value(page,0,"quotient")).toHaveText(hex(4611686018427387901n));
  await expect(value(page,0,"remainder")).toHaveText(hex(1n));
  await expect(relation(page,0)).toContainText("does not balance");
  await expect(value(page,1,"quotient")).toHaveText(hex(0x3ffffffd));
  await expect(page.locator('[data-result-register="t6"]')).toBeHidden();
  await finish(page);
  await fillSource(page,inputs(wrong.replace("divu t2","div t2").replace("remu t3","rem t3"),"-11","4"));
  await start(page);
  await expect(value(page,0,"quotient")).toHaveText(hex(-2n));
  await expect(value(page,0,"remainder")).toHaveText(hex(-3n));
  await expect(relation(page,0)).toContainText("relation balances");
  await expect(value(page,1,"quotient")).toHaveText(hex(0x3ffffffd));
  await expect(value(page,1,"remainder")).toHaveText(hex(1n));
  await finish(page);
  await page.locator('[data-chapter-draft="explore"]').first().press("Enter");
  await expect(el(page,"source")).toHaveValue(starter);
});
