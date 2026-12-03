// Canonical actual 9.1 reference. No simulated worker or mocked observations.
import {expect,test} from "@playwright/test";
import {fillSource,openTools} from "./editor-helpers.js";
import {readFile} from "node:fs/promises";
import {setTheme} from "./theme-control.js";
import {packagedRelease} from "./packaged-release.js";
const id=(page,name)=>page.locator("#"+name);
const live=(page,key)=>page.locator("[data-live-step="+key+"]");
const url="/lessons/compressed-mixed-width/";
const errors=new WeakMap();
test.beforeEach(({page})=>{const seen=[];errors.set(page,seen);page.on("pageerror",error=>seen.push(error.message));});
test.afterEach(({page})=>expect(errors.get(page)??[]).toEqual([]));
const pc=async page=>BigInt((await live(page,"current").innerText()).match(/PC (0x[0-9a-f]+)/)[1]);
async function steps(page,values,widths) {
 await expect(id(page,"debug")).toBeEnabled();
 await id(page,"debug").press("Enter");
 await expect(live(page,"current")).toContainText(widths[0]+" bytes",{timeout:20000});
 await expect(live(page,"current")).toContainText("NEXT PC");
 await expect(live(page,"current")).toContainText(widths[0]===2?"c.li":"addi");
 await expect(id(page,"mixed-width-window-rows").locator("tr")).toHaveCount(3);
 await expect(id(page,"mixed-width-window-rows").locator("tr[aria-current=step]")).toContainText("NEXT");
 await expect(live(page,"inputs")).toContainText("Source line 6");
 const base=await pc(page);
 console.log("ENTRY",String(base),widths);
 let offset=0;
 for(let i=0;i<3;i++){
  const previousText=await live(page,"current").innerText();
  const previousRow=previousText.match(/· (.+?) · (\d+ bytes) · ([0-9a-f ]+)$/);
  expect(previousRow).not.toBeNull();
  await id(page,"step").press("Enter");
  offset+=widths[i];
  await expect(live(page,"destination")).toContainText("Actual t0 = "+values[i],{timeout:20000});
  console.log("ACTUAL_STEP",values[i],String(base+BigInt(offset)));
  await expect(live(page,"current")).toContainText("PC 0x"+(base+BigInt(offset)).toString(16)+" ");
  await expect(live(page,"inputs")).toContainText("Sequential boundary");
  await expect(live(page,"last")).toContainText("LAST "+previousRow[1]+" · "+previousRow[2]+" · "+previousRow[3]);
  await expect(live(page,"last")).toContainText("0x"+(base+BigInt(offset-widths[i])).toString(16)+" → 0x"+(base+BigInt(offset)).toString(16));
  const shown=id(page,"mixed-width-window-rows");
  await expect(shown.locator("tr[data-last=true]")).toHaveAttribute("data-address","0x"+(base+BigInt(offset-widths[i])).toString(16));
  if(i<2)await expect(shown.locator("tr[aria-current=step]")).toHaveAttribute("data-address","0x"+(base+BigInt(offset)).toString(16));
 }
 await expect(live(page,"destination")).toContainText("result checkpoint");
 await expect(id(page,"mixed-width-window-rows").locator("tr[data-last=true]")).toHaveCount(1);
 await expect(id(page,"mixed-width-window-note")).toContainText("NEXT is the linked result checkpoint");
 const linkedWidths=await id(page,"mixed-width-window-rows").locator("tr td:nth-child(2)").allTextContents();
 expect(linkedWidths.map(Number)).toEqual(widths);
 return base;
}
for(const theme of ["light","dark"])test("actual starter mixed width "+theme,async({page},info)=>{
 test.setTimeout(120000);
 if(info.project.name==="phone")await page.setViewportSize({width:360,height:800});
 await page.goto(url);await setTheme(page,theme);
 await expect(id(page,"debug")).toBeEnabled();
 const original=await id(page,"source").inputValue();
 await expect(page.locator(".mixed-width-intro")).toContainText("Compressed instructions occupy 2 bytes; ordinary instructions here occupy 4.");
 expect(original).toContain("c.li t0,7");
 const geometry=async()=>page.evaluate(()=>{
  const box=s=>{const b=document.querySelector(s).getBoundingClientRect();return {top:b.top,bottom:b.bottom,height:b.height};};
  return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,editor:box("#source-editor"),toolbar:box(".build-toolbar"),action:box(".build-toolbar .primary"),reading:box('[data-live-step=destination]'),next:box('[data-live-step=current]'),last:box('[data-live-step=last]'),window:box("#mixed-width-window"),folds:document.querySelectorAll(".source-fold-placeholder").length};
 });
 const initial=await geometry();console.log("INITIAL",JSON.stringify(initial));expect(initial.overflow).toBe(0);expect(initial.folds).toBe(0);expect(initial.toolbar.top-initial.editor.bottom).toBe(0);expect(initial.action.bottom).toBeLessThanOrEqual(initial.height);
 await page.screenshot({path:`.artifacts/mixed-width-refined-${info.project.name}-${theme}-initial.png`});
 const base=await steps(page,[7,12,10],[2,4,2]);
 const observed=await geometry();console.log("RESULT",JSON.stringify(observed));expect(observed.overflow).toBe(0);expect(observed.reading.top).toBeGreaterThanOrEqual(0);expect(observed.reading.bottom).toBeLessThanOrEqual(observed.height);expect(observed.action.top).toBeGreaterThanOrEqual(0);expect(observed.action.bottom).toBeLessThanOrEqual(observed.height);expect(observed.next.top).toBeGreaterThanOrEqual(0);expect(observed.last.bottom).toBeLessThanOrEqual(observed.height);
 await page.screenshot({path:`.artifacts/mixed-width-refined-${info.project.name}-${theme}-result.png`});
 await expect(id(page,"mixed-width-window")).toBeVisible();
 await expect(id(page,"mixed-width-details")).toBeVisible();
 await id(page,"mixed-width-details").locator("summary").click();
 const rows=id(page,"mixed-width-rows").locator("li");
 await expect(rows.nth(0)).toContainText("source line 6");await expect(rows.nth(0)).toContainText("2 bytes");await expect(rows.nth(0)).toContainText("c.li");
 await expect(rows.nth(1)).toContainText("source line 8");await expect(rows.nth(1)).toContainText("4 bytes");await expect(rows.nth(1)).toContainText("addi");
 await expect(rows.nth(2)).toContainText("source line 10");await expect(rows.nth(2)).toContainText("2 bytes");await expect(rows.nth(2)).toContainText("c.addi");
 // Presentation-only validator; not a request to execute or set the PC.
 await id(page,"mixed-width-address").fill("0x"+(base+2n).toString(16));await expect(id(page,"mixed-width-selection")).toContainText("Linked instruction start");
 await id(page,"mixed-width-address").fill("0x"+(base+4n).toString(16));await expect(id(page,"mixed-width-selection")).toContainText("inside a 4-byte instruction");
 await expect(live(page,"destination")).toContainText("Actual t0 = 10");
 await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:60000});
 await expect(id(page,"chapter-live-step")).toBeHidden();
});
test("fresh source edits, normal full-width repair, stale and cancellation",async({page},info)=>{
 test.skip(info.project.name!=="desktop");test.setTimeout(240000);
 await page.goto(url);await expect(id(page,"debug")).toBeEnabled();
 const original=await id(page,"source").inputValue();
 for(const [a,b,c,expected] of [[3,4,-1,6],[-5,7,2,4],[31,-16,-32,-17]]){
  await fillSource(page,original.replace("c.li t0,7","c.li t0,"+a).replace("addi t0,t0,5","addi t0,t0,"+b).replace("c.addi t0,-2","c.addi t0,"+c));
  await steps(page,[a,a+b,expected],[2,4,2]);await id(page,"continue").click();
  await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:60000});
 }
 // Ordinary assembler diagnostic: the source immediate cannot be encoded; no invalid executable is run.
 await fillSource(page,original.replace("c.li t0,7","c.li t0,32"));
 await id(page,"debug").click();await expect(id(page,"state-badge")).toHaveText("Error",{timeout:60000});
 await expect(id(page,"chapter-live-step")).toBeHidden();
 await expect(id(page,"diagnostic-lines")).toContainText(/illegal operands|immediate|out of range/i);
 await fillSource(page,original.replace(".option rvc\n    c.li t0,7",".option norvc\n    addi t0,x0,32"));
 await steps(page,[32,37,35],[4,4,2]);await expect(live(page,"destination")).toContainText("Actual t0 = 35");
 await fillSource(page,original);await expect(id(page,"chapter-live-step")).toBeHidden();
 if(await id(page,"stop").isEnabled())await id(page,"stop").click();await expect(id(page,"chapter-live-step")).toBeHidden();
 await id(page,"debug").click();await id(page,"stop").click();await expect(id(page,"chapter-live-step")).toBeHidden();
 await id(page,"restore").click();await expect(id(page,"source")).toHaveValue(original);
});
test("fresh disconnected replay in saved local release",async({page,context},info)=>{
 test.skip(info.project.name!=="desktop");test.setTimeout(180000);
 const pack=await packagedRelease(context);
 try{
  await page.goto(pack.base+"/");await id(page,"app-status-open").click();await id(page,"download-update").click();
  await expect(id(page,"version-status")).toContainText("Downloaded and ready",{timeout:120000});
  await context.setOffline(true);await page.goto(pack.base+url);
  expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBeTruthy();
  await expect(id(page,"debug")).toBeEnabled();
  const original=await id(page,"source").inputValue();
  await fillSource(page,original.replace("c.li t0,7","c.li t0,3").replace("addi t0,t0,5","addi t0,t0,4").replace("c.addi t0,-2","c.addi t0,-1"));
  await steps(page,[3,7,6],[2,4,2]);
  await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:60000});
 }finally{await pack.close();}
});

test("visible 9.1 drafts and repaired source export/import",async({page,context},info)=>{
 test.skip(info.project.name!=="desktop","One exact visible draft and common source transfer");
 test.setTimeout(180000);
 await page.goto(url);await expect(id(page,"debug")).toBeEnabled();
 const starter=await id(page,"source").inputValue();
 const exercise=page.locator("#chapter-exercise [data-chapter-draft=exercise]");
 const repairReference=page.locator("#chapter-repair [data-chapter-draft=repair]");
 await expect(page.locator("#chapter-exercise")).toContainText("listing-only");
 await expect(page.getByText("They are assembler controls, not instructions executed by the CPU.",{exact:false})).toBeVisible();
 await exercise.click();await expect(id(page,"source")).toHaveValue(/c.li t0,32/);
 // Change the actual visible complete draft to ordinary valid source before executing.
 const exerciseSource=await id(page,"source").inputValue();
 const repaired=exerciseSource.replace(".option rvc\n    c.li t0,32",".option norvc\n    addi t0,x0,32");
 await fillSource(page,repaired);await steps(page,[32,37,35],[4,4,2]);
 await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:45000});
 const downloaded=page.waitForEvent("download");await id(page,"download").click();
 const payload=await readFile(await (await downloaded).path());expect(payload.toString()).toBe(repaired);
 await repairReference.click();await expect(id(page,"source")).toHaveValue(repaired);
 await exercise.click();await expect(id(page,"source")).toHaveValue(repaired);
 // The named draft keeps its own source while returning to the separate example.
 await page.locator("#chapter-draft-controls [data-chapter-draft=explore]").click();
 await expect(id(page,"source")).toHaveValue(starter);
 await exercise.click();await expect(id(page,"source")).toHaveValue(repaired);
 const project=await context.newPage();await project.goto("/playground/");
 await openTools(project,"projects");
 const actions=project.locator(".project-actions");
 if(!await actions.evaluate(el=>el.open))await actions.locator(":scope > summary").click();
 const file=project.waitForEvent("filechooser");await id(project,"import-file").click();
 await (await file).setFiles({name:"mixed-width-repair.s",mimeType:"text/plain",buffer:payload});
 await expect(id(project,"import-project-kind")).toHaveValue("program");
 await project.getByRole("button",{name:"Open imported project"}).click();
 await expect(id(project,"source")).toHaveValue(repaired);
 const line=repaired.split("\n").findIndex(x=>x.trim()==="inspect_result:")+2;
 await project.locator(`[data-breakpoint-line="${line}"]`).click();await id(project,"debug").click();
 await expect(id(project,"state-badge")).toHaveText("Paused",{timeout:45000});
 await openTools(project,"registers");
 await expect(id(project,"t0-decimal")).toHaveText("35");
 await id(project,"continue").click();await expect(id(project,"state-badge")).toHaveText("Finished",{timeout:45000});
 console.log("DRAFT_TRANSFER",JSON.stringify({bytes:payload.length,t0:35,exactSource:true,separateDraft:true}));
});
