// Copyright © 2026 Christopher Snow
import {startChapterActivity,chooseChapterBreakpoint} from "./chapter2-actions.js";
import { expect,test } from "@playwright/test";
import { fillSource } from "./editor-helpers.js";
import { setTheme } from "./theme-control.js";
const field=(page,reg,type="hex")=>page.locator(`[data-number-register="${reg}"] [data-read="${type}"]`);
const value=hex=>"0x"+BigInt.asUintN(64,BigInt(hex)).toString(16).padStart(16,"0");
const source=page=>page.locator("#source");
const badge=page=>page.locator("#state-badge");
const pause=async page=>expect(badge(page)).toHaveText("Paused",{timeout:45000});
const selectResult=async page=>{await chooseChapterBreakpoint(page,"chapter-breakpoint");};
const debug=async page=>{await startChapterActivity(page);await pause(page);};
const step=async page=>{await page.locator("#step").press("Enter");await pause(page);await expect(page.locator("#step")).toBeFocused();};
const result=async page=>expect(page.locator("#number-observation-status")).toContainText("at inspect_result");
const finish=async page=>{await page.locator("#continue").press("Enter");await expect(badge(page)).toHaveText("Finished",{timeout:45000});await expect(field(page,"t2")).toHaveText("—");};
const withInputs=(text,a,b)=>text.replace(/li t0, [^\n]+/,"li t0, "+a).replace(/li t1, [^\n]+/,"li t1, "+b);
async function capture(page, name, info){
  if(info.project.name!=="desktop")return;
  for(const width of [360,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    for(const theme of ["light","dark"]){
      await setTheme(page,theme);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      const geometry=await page.evaluate(()=>{
        const editor=document.querySelector(".editor-panel").getBoundingClientRect();
        const observation=document.querySelector("#number-observation"),obs=observation.getBoundingClientRect();
        const result=observation.hasAttribute("data-at-result"),toolbar=document.querySelector(".build-toolbar").getBoundingClientRect();
        const resultHeading=document.querySelector("#arithmetic-result-heading").getBoundingClientRect();
        return {result,side:obs.left>=editor.right-1&&Math.abs(obs.top-editor.top)<20,
          stacked:obs.top>=editor.bottom-1,within:obs.left>=0&&obs.right<=innerWidth,
          resultGap:document.querySelector("#chapter-live-step").getBoundingClientRect().top-toolbar.bottom,toolbarY:document.querySelector(".build-toolbar .primary").getBoundingClientRect().top+scrollY};
      });
      expect(geometry.within).toBe(true);expect(width>=951?geometry.side:geometry.stacked).toBe(true);
      if(width===360)expect(geometry.toolbarY).toBeLessThan(850);
      if(geometry.result)expect(Math.abs(geometry.resultGap)).toBeLessThanOrEqual(16);
      if(width===360 || geometry.result) console.log(`${name} ${width} ${theme} toolbar Y=${Math.round(geometry.toolbarY)}, result gap=${geometry.result ? Math.round(geometry.resultGap):"n/a"}`);
      await expect(page.locator("#starting-state")).toBeHidden();
      await expect(page.locator(".workspace-identity")).toBeHidden();
      const cell=page.locator("#arithmetic-step-rows td").first();
      if(await cell.isVisible()){
        const layout=await cell.evaluate(td=>({display:getComputedStyle(td).display,label:getComputedStyle(td.firstElementChild).display}));
        expect(layout.display).toBe(width<=420?"block":"table-cell");
        expect(layout.label).toBe(width<=420?"block":"none");
        await expect(page.locator(".arith-step-table").getByRole("columnheader")).toHaveCount(3);
      }
      const live=await page.locator('#state-badge').textContent()==='Paused';
      const compact=page.locator('#chapter-live-step');
      if(live){
        await expect(compact).toBeVisible();
        const gap=await page.evaluate(()=>document.querySelector('#chapter-live-step').getBoundingClientRect().top-document.querySelector('.build-toolbar').getBoundingClientRect().bottom);
        expect(gap).toBeGreaterThanOrEqual(0);expect(gap).toBeLessThanOrEqual(16);
        console.log(`live summary ${width} ${theme} gap=${Math.round(gap)}`);
      }else await expect(compact).toBeHidden();
      await page.screenshot({path:`.artifacts/chapter2-arithmetic-${name}-${width}-${theme}.png`,fullPage:true});
    }
  }
}
test("2.3 actual arithmetic steps, wrapped input, diagnostic recovery, separate exercise and folding",async({page},info)=>{
  test.setTimeout(180000);
  await page.goto("/lessons/add-subtract/");
  const starter=await source(page).inputValue();
  await expect(page.locator("#chapter-start-breakpoint")).toBeChecked();
  await startChapterActivity(page);await pause(page);
  await expect(page.locator("#number-observation-status")).toContainText(/add\s+t2,t0,t1/);
  await expect(field(page,"t0")).toHaveText(value(7));await expect(field(page,"t1")).toHaveText(value(5));
  const old=await field(page,"t2").textContent();
  await expect(page.locator("#arithmetic-step-rows")).toContainText("t2: "+old+" → Not yet executed");
  await capture(page,"add-before",info);
  await step(page);
  await expect(field(page,"t2")).toHaveText(value(12));
  await expect(page.locator("#arithmetic-step-rows")).toContainText("t2: "+old+" → "+value(12));
  await capture(page,"add-after",info);
  await step(page);await expect(field(page,"t3","signed")).toHaveText("9");
  await step(page);await expect(field(page,"t4","signed")).toHaveText("4");
  await step(page);await expect(field(page,"zero")).toHaveText(value(0));await result(page);
  await expect(page.locator("#arithmetic-step-rows")).toContainText("x0: "+value(0)+" → "+value(0));
  await expect(page.locator("#arithmetic-result")).toBeVisible();
  await expect(page.locator("#arithmetic-result [data-result-register]")).toHaveCount(4);
  await expect(page.locator('[data-result-register="t2"] [data-read="unsigned"]')).toHaveText("12");
  await expect(page.locator("#arithmetic-details")).toHaveJSProperty("open",false);
  await expect(page.locator("#arithmetic-step-rows")).not.toContainText("Before · addi a0");
  await capture(page,"add-result",info);
  await page.locator("#arithmetic-details > summary").press("Enter");
  await expect(page.locator("#arithmetic-step-rows")).toBeVisible();
  await finish(page);
  await expect(page.locator("#arithmetic-result")).toBeHidden();
  await fillSource(page,withInputs(starter,"0xffffffffffffffff","1"));
  await selectResult(page);await debug(page);await result(page);
  await expect(field(page,"t2")).toHaveText(value(0));
  await expect(field(page,"t3","signed")).toHaveText("-3");
  await expect(field(page,"t4","unsigned")).toHaveText("18446744073709551612");
  await capture(page,"add-wrap",info);
  await finish(page);
  await page.locator("#restore").click();
  await expect(source(page)).toHaveValue(starter);
  await selectResult(page);
  await fillSource(page,starter.replace("t2, -3","t2, 2048"));
  await startChapterActivity(page);await expect(badge(page)).toHaveText("Error",{timeout:45000});
  await expect(page.locator("#diagnostic-lines")).toContainText(/illegal operands|immediate|out of range/i);
  await expect(field(page,"t2")).toHaveText("—");
  await capture(page,"immediate-error",info);
  await page.locator(".cm-content").press("Control+z");await expect(source(page)).toHaveValue(starter);
  await debug(page);await result(page);await expect(field(page,"t2")).toHaveText(value(12));
  await finish(page);
  await page.locator('#chapter-exercise [data-chapter-draft="exercise"]').click();
  const exercise=await source(page).inputValue();
  await expect(page.locator("#chapter-breakpoint")).toBeChecked();
  await debug(page);await result(page);await expect(field(page,"t2")).toHaveText(value(15));
  await fillSource(page,exercise.replace("t2, 3","t2, -3"));
  await expect(field(page,"t2")).toHaveText("—");
  await debug(page);await result(page);await expect(field(page,"t2")).toHaveText(value(9));
  await expect(field(page,"t0")).toHaveText(value(7));await expect(field(page,"t1")).toHaveText(value(5));
  await page.locator('[data-chapter-draft="explore"]').click();
  await expect(source(page)).toHaveValue(starter);await expect(page.locator("#chapter-start-breakpoint")).toBeChecked();
  await page.locator("#focus-source").click();await expect(page.locator("#focus-source")).toHaveAttribute("aria-pressed","true");
  await expect(source(page)).toHaveValue(starter);
  await page.reload();await expect(source(page)).toHaveValue(starter);
  await page.locator('#chapter-exercise [data-chapter-draft="exercise"]').click();
  await expect(source(page)).toHaveValue(exercise.replace("t2, 3","t2, -3"));
});
test("2.4 genuine carry and signed checks with intermediate labels, exercise and elapsed draft",async({page},info)=>{
  test.setTimeout(180000);
  await page.goto("/lessons/carry-overflow/");
  const starter=await source(page).inputValue();
  await debug(page);
  await expect(page.locator("#number-observation-status")).toContainText(/sltu\s+t3,t2,t0/);
  await expect(field(page,"t2")).toHaveText(value(0));
  const role=reg=>page.locator(`[data-number-register="${reg}"] [data-register-role]`);
  await expect(role("t3")).toHaveText("Carry not yet computed");
  await capture(page,"carry-before",info);
  await step(page);await expect(field(page,"t3","unsigned")).toHaveText("1");await expect(page.locator("[data-live-step=last]")).toContainText("sltu");await expect(page.locator("[data-live-step=destination]")).toContainText("Actual t3 = 0x0000000000000001");
  await expect(role("t3")).toContainText("ordinary register");
  await expect(role("t4")).not.toContainText("Signed-overflow indicator");
  await capture(page,"carry-after",info);
  for(let i=0;i<5;i++){
    await step(page);await expect(role("t4")).not.toContainText("Signed-overflow indicator");
  }
  await step(page);await result(page);
  await expect(field(page,"t4","unsigned")).toHaveText("0");
  await expect(role("t4")).toContainText("Signed-overflow indicator");
  await expect(page.locator("#arithmetic-reference")).toContainText("not observed CPU state");
  await expect(page.locator("#arithmetic-result [data-result-register]")).toHaveCount(3);
  await expect(page.locator('[data-result-register="t3"] [data-read="unsigned"]')).toHaveText("1");
  await expect(page.locator('[data-result-register="t4"] [data-register-role]')).toHaveText("Signed-overflow indicator (ordinary register)");
  await expect(page.locator("#arithmetic-details")).toHaveJSProperty("open",false);
  await expect(page.locator("#arithmetic-step-rows")).not.toContainText("Before · addi a0");
  await capture(page,"overflow-result",info);
  await page.locator("#arithmetic-details > summary").press("Enter");
  await expect(page.locator("#arithmetic-step-rows")).toContainText("Last step");
  await finish(page);
  await fillSource(page,withInputs(starter,"0x8000000000000000","0x8000000000000000"));
  await selectResult(page);await debug(page);await result(page);
  await expect(field(page,"t2")).toHaveText(value(0));await expect(field(page,"t3","unsigned")).toHaveText("1");await expect(field(page,"t4","unsigned")).toHaveText("1");
  await capture(page,"both",info);
  await finish(page);
  await page.locator('#chapter-exercise [data-chapter-draft="exercise"]').click();
  const wrong=await source(page).inputValue();
  await debug(page);await result(page);
  await expect(field(page,"t3","unsigned")).toHaveText("0");await expect(field(page,"t4","unsigned")).toHaveText("1");
  await expect(role("t4")).toBeHidden();
  await expect(page.locator('[data-result-register="t4"] [data-register-role]')).toBeHidden();
  await expect(page.locator('[data-result-register="t4"] [data-read="unsigned"]')).toHaveText("1");
  const fixed=wrong.replace("sltu t3, t0, t2","sltu t3, t2, t0").replace("or t4, t4, t5","and t4, t4, t5");
  await fillSource(page,fixed);await debug(page);await result(page);
  await expect(field(page,"t3","unsigned")).toHaveText("1");await expect(field(page,"t4","unsigned")).toHaveText("0");
  await page.locator('#chapter-elapsed [data-chapter-draft="elapsed"]').click();
  await expect(source(page)).toHaveValue(/sub t2, t1, t0/);
  await debug(page);await result(page);await expect(field(page,"t2","unsigned")).toHaveText("5");
  await expect(page.locator("#arithmetic-reference")).toBeHidden();
  await page.locator('[data-chapter-draft="explore"]').click();
  await expect(source(page)).toHaveValue(withInputs(starter,"0x8000000000000000","0x8000000000000000"));
});
