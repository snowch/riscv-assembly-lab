// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {fillSource} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";

const matrix=process.env.CHAPTER1_VIEWPORT_MATRIX==="1";
const cases=matrix?[[360,800],[768,1024]].flatMap(([width,height])=>["light","dark"].map(theme=>({width,height,theme}))):[null];
const current=page=>page.locator('#chapter-live-step [data-live-step="current"]');
const destination=page=>page.locator('#chapter-live-step [data-live-step="destination"]');
const executed=page=>page.locator('#chapter-live-step [data-live-step="last"]');
const detail=page=>page.locator("#opening-step-detail");
const observed=(page,name,which)=>detail(page).locator(`tr[data-register="${name}"] [data-step-reading="${which}"]`);
const badge=page=>page.locator("#state-badge");
async function nextStep(page){
  const at=await current(page).textContent();
  await page.locator("#step").press("Enter");
  await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await expect(current(page)).not.toHaveText(at);
}
async function visibleFeedback(page){
  await expect.poll(()=>page.evaluate(()=>{
    const source=document.querySelector("#source-editor").getBoundingClientRect();
    const action=document.querySelector("#step").getBoundingClientRect();
    const result=document.querySelector('#chapter-live-step [data-live-step="destination"]').getBoundingClientRect();
    const next=document.querySelector('#chapter-live-step [data-live-step="current"]').getBoundingClientRect();
    return [action,result,next].every(r=>r.top>=0&&r.bottom<=innerHeight)
      && Math.min(source.bottom,innerHeight)-Math.max(source.top,0)>=60;
  })).toBe(true);
}
for(const route of ["meet-the-machine","source-to-machine"])for(const viewport of cases)
test("First-use definitions and actual opening steps "+route+(viewport?" "+viewport.width+" "+viewport.theme:""),async({page},info)=>{
  test.skip(matrix&&info.project.name!=="desktop","Explicit viewport matrix");
  test.setTimeout(120000);
  if(viewport)await page.setViewportSize({width:viewport.width,height:viewport.height});
  await page.goto("/lessons/"+route+"/");
  if(viewport)await setTheme(page,viewport.theme);
  await page.evaluate(()=>scrollTo(0,0));
  const suffix=viewport?viewport.width+"-"+viewport.theme:info.project.name;
  const capture=moment=>page.screenshot({path:`.artifacts/opening-first-${route}-${suffix}-${moment}.png`});
  const intro=page.locator(".reference-introduction");
  const task=page.locator(".reference-first-action");
  if(route==="meet-the-machine"){
    await expect(intro).toContainText("Registers hold values inside the processor.");
    await expect(intro).toContainText("The program counter (PC) is the address of the next instruction");
    await expect(intro).toContainText("old t2 is not an input to ADD");
    await expect(intro).toContainText("the destination comes first");
    await expect(intro).toContainText("x0 always reads zero and ignores writes; the disassembler calls it zero");
    await expect(intro).toContainText("set, copy and clear registers");
    await expect(intro).toContainText("ADDI (add immediate) adds a number written directly in the instruction to a register value");
    await expect(intro).toContainText("ADD adds the values in two registers");
  } else {
    await expect(intro).toContainText("pseudo-instruction that may expand into several machine instructions");
    await expect(task).toContainText("Count the rows in Machine instructions");
  }
  await expect(task).toContainText("Choose Start stepping");
  const initial=await page.evaluate(()=>{
    const r=s=>document.querySelector(s).getBoundingClientRect();
    const source=r("#source-editor");
    const lines=[...document.querySelectorAll(".cm-line")].filter(n=>{const x=n.getBoundingClientRect();return n.textContent.trim()&&x.top>=0&&x.bottom<=innerHeight&&x.bottom<=source.bottom}).length;
    return {beforeTask:r(".reference-introduction").bottom<=r(".reference-first-action").top,lines,sourceActionGap:r(".build-toolbar").top-source.bottom,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(initial.beforeTask).toBe(true);
  expect(initial.overflow).toBeLessThanOrEqual(0);
  expect(initial.sourceActionGap).toBeLessThanOrEqual(16);
  if(viewport)expect(initial.lines).toBeGreaterThanOrEqual(viewport.width===360?1:3);
  await capture("initial");
  const starter=await page.locator("#source").inputValue();
  if(route==="meet-the-machine")await fillSource(page,starter.replace("t1, x0, 4","t1, x0, 9"));
  await page.locator("#step").click();
  await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await expect(current(page)).toContainText("Next instruction at PC ");
  if(route==="meet-the-machine"){
    await expect(current(page)).toContainText(/addi\s+t0,zero,3/);
    await expect(page.locator("#machine-memory [aria-current='step']")).toContainText(/addi\s+t0,zero,3/);
    await expect(page.locator("#machine-observation")).toContainText(/addi\s+t0,zero,3/);
  }
  await expect(detail(page)).toBeHidden();
  const reg=name=>route==="meet-the-machine"?page.locator(`[data-machine="${name}"]`):page.locator(`[data-instruction-register="${name}"]`);
  const prior0=await reg("t0").textContent();
  await nextStep(page);
  const first=route==="meet-the-machine"?"3":"4096";
  await expect(destination(page)).toContainText("Actual t0 = "+first);
  await expect(observed(page,"t0","previous")).toHaveText(BigInt.asIntN(64,BigInt(prior0)).toString());
  await expect(observed(page,"t0","current")).toHaveText(first);
  await expect(executed(page)).toContainText("Executed:");
  if(route==="meet-the-machine"){
    await expect(executed(page)).toContainText(/addi\s+t0,zero,3/);
    await expect(current(page)).toContainText(/addi\s+t1,zero,9/);
  }
  if(route==="source-to-machine"){
    await expect(page.locator('[data-live-step="inputs"]')).toContainText("Next source line");
    await expect(page.locator('.instruction-source-group[data-source-line="5"] .instruction-bytes')).toHaveCount(2);
  }
  await visibleFeedback(page);await capture("first-step");
  const secondReg=route==="meet-the-machine"?"t1":"t0";
  const priorSecond=await reg(secondReg).textContent();
  await nextStep(page);
  const second=route==="meet-the-machine"?"9":"4097";
  await expect(destination(page)).toContainText("Actual "+secondReg+" = "+second);
  await expect(observed(page,secondReg,"previous")).toHaveText(BigInt.asIntN(64,BigInt(priorSecond)).toString());
  await expect(observed(page,secondReg,"current")).toHaveText(second);
  await visibleFeedback(page);await capture("second-step");
  if(route==="meet-the-machine"){
    const before=await reg("t2").textContent();
    await nextStep(page);
    await expect(destination(page)).toHaveText("Actual t2 = 12 · x0 = 0");
    await expect(observed(page,"t2","previous")).toHaveText(BigInt.asIntN(64,BigInt(before)).toString());
    await expect(observed(page,"t2","current")).toHaveText("12");
    await expect(executed(page)).toContainText("add");
    await expect(current(page)).toContainText(/addi\s+a0,zero,0/);
    await visibleFeedback(page);await capture("result");
  }
  // Detailed previous contents, explicitly opened only after the real action
  // viewport evidence, not by test-side scrolling before result assertions.
  await page.getByRole("link",{name:"Detailed actual observations"}).click();
  await detail(page).locator("summary").click();
  await expect(detail(page)).toHaveJSProperty("open",true);
  await expect(detail(page).locator("table")).toBeVisible();
  await capture("previous-detail");
  console.log("OPENING_FIRST_USE",JSON.stringify({route,viewport,initial,actual:await destination(page).textContent(),next:await current(page).textContent(),previous:await detail(page).locator("tbody").innerText()}));
  await page.locator("#stop").click();await expect(detail(page)).toBeHidden();
  await expect(detail(page).locator("tbody tr")).toHaveCount(0);
});

test("Actual initialized previous register contents are not ADD inputs or the compact result",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto("/lessons/meet-the-machine/");
  const starter=await page.locator("#source").inputValue();
  const source=starter.replace("addi t1, x0, 4","addi t1, x0, 9\n    addi t2, x0, 99");
  await fillSource(page,source);
  await page.locator("#step").click();await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  for(let i=0;i<3;i++)await nextStep(page);
  await expect(destination(page)).toHaveText("Actual t2 = 99 · x0 = 0");
  await nextStep(page);
  await expect(destination(page)).toHaveText("Actual t2 = 12 · x0 = 0");
  await expect(observed(page,"t2","previous")).toHaveText("99");
  await expect(observed(page,"t2","current")).toHaveText("12");
  await expect(page.locator('[data-machine="t0"]')).toHaveText("3");
  await expect(page.locator('[data-machine="t1"]')).toHaveText("9");
  await visibleFeedback(page);
  await page.screenshot({path:".artifacts/opening-initialized-result-"+info.project.name+".png"});
  await fillSource(page,source.replace("t2, x0, 99","t2, x0, 40"));
  await expect(page.locator("#chapter-live-step")).toBeHidden();
  await expect(detail(page)).toBeHidden();await expect(detail(page).locator("tbody tr")).toHaveCount(0);
});

test("Same-value linked ADD is an actual destination write, not a changed-register guess",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto("/lessons/meet-the-machine/");
  const starter=await page.locator("#source").inputValue();
  const source=starter.replace("addi t1, x0, 4","addi t1, x0, 9\n    addi t2, x0, 12");
  await fillSource(page,source);
  await page.locator("#step").click();await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  for(let i=0;i<3;i++)await nextStep(page);
  await expect(destination(page)).toHaveText("Actual t2 = 12 · x0 = 0");
  await nextStep(page);
  await expect(executed(page)).toContainText("add");
  await expect(destination(page)).toHaveText("Actual t2 = 12 (unchanged) · x0 = 0");
  await expect(observed(page,"t2","previous")).toHaveText("12");
  await expect(observed(page,"t2","current")).toHaveText("12");
  await expect(page.locator("#opening-step-detail-unchanged")).toHaveText("No displayed register changed during this single step.");
  await expect(page.locator("#opening-step-detail-unchanged")).not.toHaveAttribute("hidden","");
  await visibleFeedback(page);
  await page.screenshot({path:".artifacts/opening-equal-result-"+info.project.name+".png"});
  await page.getByRole("link",{name:"Detailed actual observations"}).click();
  await detail(page).locator("summary").click();
  await expect(detail(page).locator("table")).toBeVisible();
  await expect(page.locator("#opening-step-detail-unchanged")).toBeVisible();
  await page.screenshot({path:".artifacts/opening-equal-detail-"+info.project.name+".png"});
  await fillSource(page,source.replace("t2, x0, 12","t2, x0, 99"));
  await expect(page.locator("#chapter-live-step")).toBeHidden();
  await expect(detail(page)).toBeHidden();await expect(detail(page).locator("tbody tr")).toHaveCount(0);
  await page.locator("#step").click();await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  await expect(detail(page)).toBeHidden();await expect(destination(page)).toHaveText("");
  await page.locator("#stop").click();await expect(page.locator("#chapter-live-step")).toBeHidden();
  await expect(detail(page)).toBeHidden();await expect(detail(page).locator("tbody tr")).toHaveCount(0);
});

test("Linked x0, branch and store steps do not invent a destination",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/lessons/meet-the-machine/");
  const starter=await page.locator("#source").inputValue();
  const source=starter.replace("add  t2, t0, t1","add x0, t0, t1\n    beq x0, x0, store_here\nstore_here:\n    addi sp, sp, -16\n    sd t0, 0(sp)\n    addi sp, sp, 16");
  expect(source).not.toBe(starter);
  await fillSource(page,source);
  await page.locator("#step").click();await expect(badge(page)).toHaveText("Paused",{timeout:45000});
  for(let i=0;i<2;i++)await nextStep(page);
  for(const op of [/add|mv/,/beq|beqz/]){
    await nextStep(page);
    await expect(executed(page)).toContainText(op);
    await expect(destination(page)).toHaveText("No displayed register changed. · x0 = 0");
    await expect(detail(page).locator("tbody tr")).toHaveCount(0);
  }
  await nextStep(page); // adjust stack; sp is not a tracked register on this route
  await nextStep(page);
  await expect(executed(page)).toContainText("sd");
  await expect(destination(page)).toHaveText("No displayed register changed. · x0 = 0");
  await expect(detail(page).locator("tbody tr")).toHaveCount(0);
  await page.locator("#stop").click();await expect(detail(page)).toBeHidden();
});
