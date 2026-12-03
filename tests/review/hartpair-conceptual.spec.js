// Copyright © 2026 Christopher Snow
// Only changed 10.1 conceptual activity plus existing normal Run geometry.
import {test,expect} from "@playwright/test";
import {mkdir,readFile} from "node:fs/promises";
import {setTheme} from "../browser/theme-control.js";
const profiles=[[360,800],[768,900],[1024,900],[1440,1000]],evidence=process.env.SHARED_COUNTER_EVIDENCE;
const source=await readFile(new URL("../../content/chapter-10/two-harts-shared-word/lesson.s",import.meta.url),"utf8");
const actualCue="Each hart has its own registers and PC. Both read shared 0 before writing. Each adds 1: how many survive?";
const actualLabel='[data-live-step="destination"]';
async function shot(page,name,width,theme){if(evidence){await mkdir(evidence,{recursive:true});await page.screenshot({path:`${evidence}/${name}-${width}-${theme}.png`});}}
async function actualGeometry(page,width,height,phase,theme){
 const geo=await page.evaluate(phase=>{
  const box=r=>({t:r.top,b:r.bottom,l:r.left,r:r.right});
  const rows=phase==="result"?[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(box)}):[];
  return {width:innerWidth,height:innerHeight,scroll:document.documentElement.scrollWidth,scrollY,run:box(document.querySelector("#run").getBoundingClientRect()),picker:phase==="result"?box(document.querySelector("#pair-hart-select").getBoundingClientRect()):null,rows};
 },phase);
 expect(geo.width).toBe(width);expect(geo.height).toBe(height);expect(geo.scroll).toBe(width);
 if(phase==="initial")expect(geo.scrollY).toBe(0);
 for(const r of [geo.run,...(geo.picker?[geo.picker]:[]),...geo.rows]){expect(r.t).toBeGreaterThanOrEqual(0);expect(r.b).toBeLessThanOrEqual(height);expect(r.l).toBeGreaterThanOrEqual(0);expect(r.r).toBeLessThanOrEqual(width);}
 console.log("ACTUAL",phase,width,theme,JSON.stringify(geo));
}
async function modelGeometry(page,width,height,theme){
 const geo=await page.evaluate(()=>{
  const box=e=>{const r=e.getBoundingClientRect();return {t:r.top,b:r.bottom,l:r.left,r:r.right};};
  return {width:innerWidth,height:innerHeight,scroll:document.documentElement.scrollWidth,model:box(document.querySelector("#shared-counter-model > summary")),actions:[...document.querySelectorAll("[data-counter-event]")].map(box),status:box(document.querySelector("#shared-counter-status")),table:box(document.querySelector(".shared-counter-table"))};
 });
 expect(geo.width).toBe(width);expect(geo.height).toBe(height);expect(geo.scroll).toBe(width);
 for(const r of [geo.model,...geo.actions,geo.status,geo.table]){expect(r.t).toBeGreaterThanOrEqual(0);expect(r.b).toBeLessThanOrEqual(height);expect(r.l).toBeGreaterThanOrEqual(0);expect(r.r).toBeLessThanOrEqual(width);}
 console.log("MODEL",width,theme,JSON.stringify(geo));
}
for(const [width,height] of profiles)for(const theme of ["light","dark"])test(`10.1 actual normal Run and independent model at ${width} ${theme}`,async({page})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width,height});
 await page.goto("/lessons/two-harts-shared-word/");
 await setTheme(page,theme);
 const model=page.locator("#shared-counter-model"),summary=model.locator(":scope > summary"),value=model.locator("#shared-counter-value"),state=model.locator("#shared-counter-harts"),back=model.locator("#shared-counter-back"),reset=model.locator("#shared-counter-reset"),initial=model.locator("#shared-counter-initial");
 const button=event=>model.locator('[data-counter-event="'+event+'"]');
 const act=event=>button(event).press("Enter");
 await expect(page.locator(".reference-first-action")).toHaveText(actualCue);
 await expect(page.locator("#source")).toHaveValue(source);
 await expect(model).not.toHaveAttribute("open","");
 await expect(page.locator("#run")).toBeEnabled({timeout:30000});
 await actualGeometry(page,width,height,"initial",theme);
 await shot(page,"actual-initial",width,theme);
 await page.locator("#run").click();
 await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
 await expect(page.locator(actualLabel)).toHaveText("Shared counter 1",{timeout:60000});
 await expect(page.locator("#pair-memory")).toContainText("done words (32 bits each): H0 1 · H1 1");
 await actualGeometry(page,width,height,"result",theme);
 await shot(page,"actual-result",width,theme);
 const actualBefore=await page.locator("#chapter-live-step").innerText();
 await summary.focus();await summary.press("Enter");
 await expect(model).toHaveAttribute("open","");
 await model.evaluate(e=>e.scrollIntoView({block:"start"}));
 await expect(model.getByText("This model does not execute CPU instructions or edit source.",{exact:false})).toBeVisible();
 await expect(button("W0")).toBeDisabled();await expect(button("W1")).toBeDisabled();await expect(back).toBeDisabled();
 await act("R0");await expect(state.locator("tr").first()).toHaveText("H00"+"1 (pending)");
 await act("R1");await act("W0");await act("W1");
 await expect(value).toHaveText("1");await expect(state.locator("tr")).toHaveText(["H001 (wrote)","H101 (wrote)"]);
 await modelGeometry(page,width,height,theme);
 await shot(page,"conceptual-interleaved",width,theme);
 await back.press("Enter");await expect(button("W1")).toBeEnabled();await expect(state.locator("tr").last()).toHaveText("H101 (pending)");
 await reset.press("Enter");await expect(value).toHaveText("0");await expect(back).toBeDisabled();
 for(const order of [["R0","W0","R1","W1"],["R1","W1","R0","W0"]]){
  for(const event of order)await act(event);
  await expect(value).toHaveText("2");await reset.press("Enter");
 }
 for(const [start,expected] of [["7","8"],["-1","0"]]){
  await initial.selectOption(start);await expect(value).toHaveText(start);
  for(const event of ["R0","R1","W1","W0"])await act(event);
  await expect(value).toHaveText(expected);
 }
 await initial.selectOption("0");await expect(back).toBeDisabled();
 const compare=model.getByText("Compare completed model orders",{exact:true});
 await compare.press("Enter");
 await expect(model.locator("#shared-counter-comparison tr")).toHaveText(["H0 read → H0 write → H1 read → H1 write2","H1 read → H1 write → H0 read → H0 write2","H0 read → H1 read → H0 write → H1 write1"]);
 await compare.press("Enter");
 await summary.press("Enter");await expect(model).not.toHaveAttribute("open","");
 expect(await page.locator("#chapter-live-step").innerText()).toBe(actualBefore);
 await expect(page.locator(actualLabel)).toHaveText("Shared counter 1");
 await expect(page.locator("#state-badge")).toHaveText("Paused");
 await expect(page.locator("#source")).toHaveValue(source);
});
