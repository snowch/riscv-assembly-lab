// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {mkdir} from "node:fs/promises";
import {setTheme} from "../browser/theme-control.js";
const profiles=[[360,800],[768,900],[1024,900],[1440,1000]],evidence=process.env.SV39_EVIDENCE;
async function geometry(page,width,height,theme,tag,capture=false){
 const geo=await page.evaluate(()=>{
  const box=sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {t:r.top,b:r.bottom,l:r.left,r:r.right};};
  return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,y:scrollY,actions:box(".tlb-actions"),result:box("#sv39-result"),table:box("#sv39-model > table")};
 });
 console.log("MODEL",tag,width,theme,JSON.stringify(geo));
 expect(geo.w).toBe(width);expect(geo.h).toBe(height);expect(geo.scroll).toBe(width);expect(geo.y).toBe(0);
 for(const box of [geo.actions,geo.result,geo.table]){expect(box.t).toBeGreaterThanOrEqual(0);expect(box.b).toBeLessThanOrEqual(height);expect(box.l).toBeGreaterThanOrEqual(0);expect(box.r).toBeLessThanOrEqual(width);}
 if(capture&&evidence){await mkdir(evidence,{recursive:true});await page.screenshot({path:`${evidence}/${tag}-${width}-${theme}.png`});}
}
for(const [width,height] of profiles)for(const theme of ["light","dark"])test(`11.6 fixed positive Sv39 model ${width} ${theme}`,async({page})=>{
 await page.setViewportSize({width,height});await page.goto("/lessons/sv39-page-walk/");await setTheme(page,theme);
 const model=page.locator("#sv39-model"),next=model.locator("#sv39-next"),back=model.locator("#sv39-back"),reset=model.locator("#sv39-reset"),choice=model.locator("#sv39-example"),status=model.locator("#sv39-status"),rows=model.locator("#sv39-levels tr");
 const advance=()=>next.press("Enter"),fields=model.locator(".sv39-fields dd");
 await expect(page.locator("main h1")).toHaveText("11.6 — Sv39 address fields and page walk");
 await expect(page.getByText("Conceptual page table, not actual guest.",{exact:false})).toBeVisible();
 await expect(page.locator("#workbench,#run,#debug,#source")).toHaveCount(0);await expect(choice.locator("option")).toHaveCount(3);
 await expect(back).toBeDisabled();await expect(rows).toHaveText(["2———","1———","0———"]);
 await geometry(page,width,height,theme,"initial",true);
 await advance();await expect(fields).toHaveText(["1","9","52","0x567"]);await expect(status).toHaveText("Offset 0x567 = 1383 bytes.");
 await geometry(page,width,height,theme,"decoded");
 await advance();await expect(rows).toHaveText(["20x1000080x200Table (V)","1———","0———"]);await expect(status).toContainText("next table PPN 0x200");
 await geometry(page,width,height,theme,"level2");
 await advance();await expect(rows).toHaveText(["20x1000080x200Table (V)","10x2000480x300Table (V)","0———"]);
 await geometry(page,width,height,theme,"level1");
 await advance();await expect(rows).toHaveText(["20x1000080x200Table (V)","10x2000480x300Table (V)","00x3001a00xabcLeaf"]);
 await expect(status).toHaveText("Model PA 0xabc567 · 4 KiB leaf.");await expect(next).toBeDisabled();
 await geometry(page,width,height,theme,"worked",true);
 await back.press("Enter");await expect(rows.last()).toHaveText("0———");await expect(next).toBeEnabled();
 await reset.press("Enter");await expect(fields).toHaveText(["—","—","—","—"]);await expect(back).toBeDisabled();
 for(const [index,offset,pa] of [["1","0x0","0xabc000"],["2","0xfff","0xabcfff"]]){
  await choice.selectOption(index);await expect(back).toBeDisabled();await advance();await expect(fields).toHaveText(["1","9","52",offset]);
  for(let i=0;i<3;i++)await advance();
  await expect(status).toHaveText("Model PA "+pa+" · 4 KiB leaf.");
  await geometry(page,width,height,theme,"fresh-"+index,index==="2");
 }
 await choice.selectOption("1");
 const prediction=model.getByText("Check your own arithmetic",{exact:true});await prediction.press("Enter");
 const guesses=["1","9","52","0","abc000"];
 for(const [i,v] of guesses.entries())await model.locator("#sv39-guess-"+i).fill(v);
 await model.getByRole("button",{name:"Check prediction"}).press("Enter");await expect(model.locator("#sv39-prediction-result")).toHaveText("All five fields match the fixed model.");
 await expect(fields).toHaveText(["—","—","—","—"]);await model.locator("#sv39-guess-0").fill("2");
 await model.getByRole("button",{name:"Check prediction"}).press("Enter");await expect(model.locator("#sv39-prediction-result")).toHaveText("4 of 5 fields match; compare with the model.");
 await prediction.press("Enter");
 const explanation=page.getByText("What the model means",{exact:true});await explanation.press("Enter");
 await expect(page.getByText("This is not a memory-access or permission test.",{exact:false})).toBeVisible();
 await explanation.press("Enter");
});
