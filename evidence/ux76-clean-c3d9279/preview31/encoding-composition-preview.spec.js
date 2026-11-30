import { test,expect } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";
for (const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]]) for (const theme of ["light","dark"]) {
 test(`3.1 composition preview ${width}x${height} ${theme}`,async({page})=>{
  await page.setViewportSize({width,height});
  await page.goto("/lessons/read-add-bits/");
  await expect(page.locator("#source")).toHaveValue(/_start:/);
  await setTheme(page,theme);
  const initial=await page.evaluate(()=>{
   const e=document.querySelector("#source-editor").getBoundingClientRect(),h=document.querySelector(".editor-panel .panel-heading").getBoundingClientRect();
   return {top:e.top,headingBottom:h.bottom,scroll:scrollY,overflow:document.documentElement.scrollWidth-innerWidth,lines:[...document.querySelectorAll(".cm-line")].filter(l=>{const r=l.getBoundingClientRect();return l.textContent.trim()&&r.top>=e.top&&r.bottom<=Math.min(e.bottom,innerHeight)}).length};
  });
  console.log("PREVIEW_INITIAL",width,theme,JSON.stringify(initial));
  expect(initial.scroll).toBe(0);expect(initial.overflow).toBe(0);expect(initial.headingBottom).toBeLessThan(height);expect(initial.lines).toBeGreaterThanOrEqual(width===360?1:3);
  await page.screenshot({path:`.artifacts/preview31-${width}-${theme}-top.png`});
  const source=await page.locator("#source").inputValue();
  await fillSource(page,source.replace("x0, 7","x0, 8"));
  await page.screenshot({path:`.artifacts/preview31-${width}-${theme}-edit.png`});
  await page.locator("#debug").click();
  await expect(page.locator("#encoding-word")).toHaveText("0x006283b3",{timeout:60000});
  await expect(page.locator("#chapter-live-step")).toContainText("word 0x006283b3");
  await page.locator("#step").click();
  await expect(page.locator('[data-encoding-register="t2"] [data-signed]')).toHaveText("13",{timeout:60000});
  await expect(page.locator("#chapter-live-step [data-live-step=destination]")).toContainText("13");
  const direct=await page.evaluate(()=>{
   const r=s=>document.querySelector(s).getBoundingClientRect(),a=r("#step"),o=r("#chapter-live-step [data-live-step=destination]"),e=r("#source-editor"),row=r(".build-toolbar");
   const inside=r=>r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;
   return {action:inside(a),outcome:inside(o),sourcePixels:Math.max(0,Math.min(e.bottom,innerHeight)-Math.max(e.top,0)),gap:row.top-e.bottom,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  console.log("PREVIEW_DIRECT",width,theme,JSON.stringify(direct));
  expect(direct.action).toBe(true);expect(direct.outcome).toBe(true);expect(direct.sourcePixels).toBeGreaterThan(0);expect(Math.abs(direct.gap)).toBeLessThanOrEqual(16);expect(direct.overflow).toBe(0);
  await page.screenshot({path:`.artifacts/preview31-${width}-${theme}-actual.png`});
  await page.locator("#stop").click();
  await fillSource(page,source.replace("add t2, t0, t1","not_an_instruction t2"));
  await page.locator("#debug").click();
  await expect(page.locator("#state-badge")).toHaveText("Error",{timeout:60000});
  await page.screenshot({path:`.artifacts/preview31-${width}-${theme}-error.png`});
 });
}
