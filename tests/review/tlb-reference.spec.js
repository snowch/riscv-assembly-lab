// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {mkdir} from "node:fs/promises";
import {setTheme} from "../browser/theme-control.js";
const profiles=[[360,800],[768,900],[1024,900],[1440,1000]],evidence=process.env.TLB_EVIDENCE;
async function geometry(page,width,height,theme,tag){
 const geo=await page.evaluate(()=>{
  const box=sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {t:r.top,b:r.bottom,l:r.left,r:r.right};};
  return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,y:scrollY,actions:box(".tlb-actions"),result:box("#tlb-result"),table:box("#tlb-model > table")};
 });
 console.log("MODEL",tag,width,theme,JSON.stringify(geo));
 expect(geo.w).toBe(width);expect(geo.h).toBe(height);expect(geo.scroll).toBe(width);
 expect(geo.y).toBe(0);
 for(const box of [geo.actions,geo.result,geo.table]){expect(box.t).toBeGreaterThanOrEqual(0);expect(box.b).toBeLessThanOrEqual(height);expect(box.l).toBeGreaterThanOrEqual(0);expect(box.r).toBeLessThanOrEqual(width);}
 if(evidence){await mkdir(evidence,{recursive:true});await page.screenshot({path:`${evidence}/${tag}-${width}-${theme}.png`});}
}
for(const [width,height] of profiles)for(const theme of ["light","dark"])test(`11.8 pure translation cache ${width} ${theme}`,async({page})=>{
 await page.setViewportSize({width,height});await page.goto("/lessons/tlb-sfence/");await setTheme(page,theme);
 const model=page.locator("#tlb-model"),next=model.locator("#tlb-next"),back=model.locator("#tlb-back"),reset=model.locator("#tlb-reset"),choice=model.locator("#tlb-example"),current=model.locator("#tlb-current"),mapping=model.locator("#tlb-current-mapping"),cache=model.locator("#tlb-cache tr");
 const advance=()=>next.press("Enter"),advanceN=async n=>{for(let i=0;i<n;i++)await advance();};
 await expect(page.locator("main h1")).toHaveText("11.8 — TLB and SFENCE.VMA");
 await expect(page.getByText("Model counters, not hardware measurements.",{exact:false})).toBeVisible();
 await expect(page.locator("#workbench,#run,#debug,#source")).toHaveCount(0);
 await expect(back).toBeDisabled();await expect(cache).toHaveText(["1———","2———"]);
 await geometry(page,width,height,theme,"initial");
 await advance();await expect(current).toContainText("Miss · ASID 0: VA 0x41234567 → PA 0xabc567");
 await advance();await expect(current).toContainText("Hit · ASID 0: VA 0x41234568 → PA 0xabc568");
 await advance();await expect(current).toContainText("Change model PPN to 0xdef");await expect(mapping).toHaveText("Model table PPN: 0xdef");
 await advance();await expect(current).toContainText("Hit · ASID 0: VA 0x41234568 → PA 0xabc568");
 await expect(cache.first()).toHaveText("100x412340xabc");await expect(mapping).toHaveText("Model table PPN: 0xdef");
 await geometry(page,width,height,theme,"worked");
 await advance();await expect(current).toContainText("Invalidate model: VPN 0x41234, ASID 0");await expect(mapping).toBeHidden();await expect(cache).toHaveText(["1———","2———"]);
 await advance();await expect(current).toContainText("Miss · ASID 0: VA 0x41234568 → PA 0xdef568");
 await expect(model.locator("#tlb-hits")).toHaveText("Hits: 2");await expect(model.locator("#tlb-misses")).toHaveText("Misses: 2");await expect(next).toBeDisabled();
 await back.press("Enter");await expect(cache).toHaveText(["1———","2———"]);await back.press("Enter");await expect(mapping).toHaveText("Model table PPN: 0xdef");
 await back.press("Enter");await back.press("Enter");await expect(mapping).toHaveText("Model table PPN: 0xabc");
 await reset.press("Enter");await expect(back).toBeDisabled();await expect(cache).toHaveText(["1———","2———"]);
 for(const [index,rows,outcome] of [
  ["1",["110x412340x123","2———"],"Hit"],
  ["2",["1———","2———"],"Miss"],
  ["3",["100x412350x456","2———"],"Hit"],
  ["4",["110x412340x123","2———"],"Hit"],
  ["5",["1———","2———"],"Miss"],
 ]){
  await choice.selectOption(index);await advanceN(3);await expect(cache).toHaveText(rows);await advance();await expect(current).toContainText(outcome);await advance();await expect(current).toContainText("Miss");await expect(next).toBeDisabled();
 }
 await choice.selectOption("6");await advanceN(3);await expect(cache).toHaveText(["110x412340x123","200x412340xabc"]);
 await advance();await expect(cache).toHaveText(["100x412340xabc","200x412350x456"]);
 await expect(model.locator("#tlb-hits")).toHaveText("Hits: 1");await expect(model.locator("#tlb-misses")).toHaveText("Misses: 3");
 await geometry(page,width,height,theme,"lru");
 await back.press("Enter");await expect(cache).toHaveText(["110x412340x123","200x412340xabc"]);await advanceN(2);await expect(cache).toHaveText(["100x412350x456","210x412340x123"]);await expect(current).toContainText("Miss");
 await reset.press("Enter");await expect(cache).toHaveText(["1———","2———"]);await expect(model.locator("#tlb-hits")).toHaveText("Hits: 0");
 await model.getByText("Current model mappings",{exact:true}).press("Enter");await expect(model.locator("#tlb-mappings tr")).toHaveText(["00x412340xabc","10x412340x123","00x412350x456"]);
 await model.getByText("Current model mappings",{exact:true}).press("Enter");
 const explanation=page.getByText("What the model means",{exact:true});await explanation.press("Enter");
 await expect(page.getByText("TLB means translation lookaside buffer.",{exact:false})).toBeVisible();
 await expect(page.getByText("it is not a general data-cache flush.",{exact:false})).toBeVisible();
 await explanation.press("Enter");
});
