// Copyright © 2026 Christopher Snow
// Ordinary positive execution only; classification and recorded evidence separate.
import {test,expect} from "@playwright/test";
import {mkdir,readFile} from "node:fs/promises";
import {setTheme} from "../browser/theme-control.js";
const profiles=[[360,800],[768,900],[1024,900],[1440,1000]],evidence=process.env.XI_EVIDENCE;
const routes=[
 ["privilege-csr","privilege-csr-repair.s","Actual t2 23","Conceptual privilege classification"],
 ["exceptions-interrupts","ecall-write.s","Actual saved result s0 3","Conceptual exception and interrupt classification"],
 ["guard-page-fault","ordinary-array-load.s","Actual a4 value 5","Conceptual permission classification"]
];
const configs=Object.fromEntries(await Promise.all(routes.map(async([id])=>[id,JSON.parse(await readFile(new URL("../../content/chapter-11/"+id+".json",import.meta.url),"utf8"))])));
const sources=Object.fromEntries(await Promise.all(routes.map(async([id,file])=>[id,await readFile(new URL("../../content/chapter-11/"+file,import.meta.url),"utf8")])));
function assertCanonical(embedded,canonical){
 for(const key of ["id","unit","sourceFile","firstRun","experiment","classification","chapterDrafts","foldSource"])expect(embedded[key]).toEqual(canonical[key]);
}
async function geometry(page,width,height,theme,id,tag){
 const geo=await page.evaluate(()=>{
  const box=r=>({t:r.top,b:r.bottom,l:r.left,r:r.right});
  const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{
   if(e.closest("[hidden]"))return [];const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(box);
  });
  return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,y:scrollY,run:box(document.querySelector("#run").getBoundingClientRect()),rows};
 });
 console.log("ACTUAL",id,tag,width,theme,JSON.stringify(geo));
 expect(geo.w).toBe(width);expect(geo.h).toBe(height);expect(geo.scroll).toBe(width);
 if(tag==="initial")expect(geo.y).toBe(0);
 for(const r of [geo.run,...geo.rows]){expect(r.t).toBeGreaterThanOrEqual(0);expect(r.b).toBeLessThanOrEqual(height);expect(r.l).toBeGreaterThanOrEqual(0);expect(r.r).toBeLessThanOrEqual(width);}
 if(evidence&&width===360){await mkdir(evidence,{recursive:true});await page.screenshot({path:`${evidence}/${id}-${tag}-${width}-${theme}.png`});}
}
for(const [width,height] of profiles)for(const theme of ["light","dark"])for(const [id,file,expected,heading] of routes)test(`${id} normal current result and classification ${width} ${theme}`,async({page})=>{
 await page.setViewportSize({width,height});await page.goto("/lessons/"+id+"/");await setTheme(page,theme);
 const result=id==="exceptions-interrupts"?page.locator("#ecall-write-saved"):page.locator("#positive-xi-value");
 await expect(page.locator("#source")).toHaveValue(sources[id]);
 const canonical=configs[id],embedded=await page.locator("#lesson-data").evaluate(e=>JSON.parse(e.textContent));
 assertCanonical(embedded,canonical);
 await expect(page.locator("main h1")).toHaveText(canonical.unit+" — "+canonical.title);
 await expect(page.locator(".reference-first-action")).toHaveText(canonical.firstRun);
 await expect(page.locator("#experiment")).toContainText(canonical.experiment.task);
 await expect(page.locator(".lesson-breadcrumbs [aria-current=page]")).toHaveText(canonical.unit+" — "+canonical.title);
 await expect(page.locator("#run")).toBeEnabled({timeout:30000});
 await geometry(page,width,height,theme,id,"initial");
 await page.locator("#run").click();await expect(page.locator("#state-badge")).toHaveText("Paused",{timeout:60000});
 await expect(result).toHaveText(expected,{timeout:60000});
 if(id==="guard-page-fault")await expect(page.locator("#positive-xi-address")).toHaveText(/Actual a3 address 0x[0-9a-f]+/);
 if(id==="exceptions-interrupts")await expect(page.locator("#ecall-write-output")).toHaveText("Hi\n");
 await geometry(page,width,height,theme,id,"result");
 const model=page.locator(".xi-classification:not(.xi-recorded)");await expect(model.getByRole("heading")).toHaveText(heading);await expect(model.locator("table")).toBeVisible();
 if(evidence&&width===360){await model.evaluate(e=>e.scrollIntoView({block:"start"}));await page.screenshot({path:evidence+"/"+id+"-classification-"+width+"-"+theme+".png"});}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
 await model.getByText("Check your classification",{exact:true}).press("Enter");
 await model.getByText("Reveal answer",{exact:true}).press("Enter");await expect(model.locator("details[open] details[open] p")).toBeVisible();
 if(id==="guard-page-fault"){
  await expect(model).toContainText("These are model assumptions, not observed flags.");
  await expect(model).toContainText("An out-of-range array index is a programming error.");
  await expect(model.locator("details[open] details[open] p")).toContainText("user read allowed, user write denied; supervisor-only denies user access; invalid mapping denies translation");
 }
 if(id==="exceptions-interrupts"){
  const recorded=page.locator(".xi-recorded");await recorded.locator(":scope > summary").press("Enter");
  await expect(recorded.getByText("Recorded positive CPU-bound example")).toBeVisible();
 }
 await expect(result).toHaveText(expected);await expect(page.locator("#state-badge")).toHaveText("Paused");
 await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
 await expect(page.locator("#chapter-live-step")).toBeHidden();await expect(result).toBeHidden();
 if(width===360&&theme==="dark"){
  if(!await page.locator("#download").isVisible())await page.getByRole("button",{name:"Tools",exact:true}).click();
  const pending=page.waitForEvent("download");await page.locator("#download").click();
  const download=await pending;expect(await readFile(await download.path(),"utf8")).toBe(sources[id]);
 }
});
test("fresh ordinary edits preserve current observation and historical provenance",async({page})=>{
 await page.setViewportSize({width:1440,height:1000});
 for(const [id,source,variants] of [
  ["privilege-csr",sources["privilege-csr"],[
   [sources["privilege-csr"].replace("addi t2,x0,23","addi t2,x0,17"),"Actual t2 17"],
   [sources["privilege-csr"].replace("addi t2,x0,23","addi t2,x0,-1"),"Actual t2 -1"]]],
  ["guard-page-fault",sources["guard-page-fault"],[[sources["guard-page-fault"].replace(".dword 7,-3,12,0,5",".dword 7,-3,12,0,9"),"Actual a4 value 9"]]],
  ["exceptions-interrupts",sources["exceptions-interrupts"],[[sources["exceptions-interrupts"].replace('.ascii "Hi\\n"','.ascii "A\\n"').replace("li a2,3","li a2,2"),"Actual saved result s0 2"]]]
 ]){
  await page.goto("/lessons/"+id+"/");const result=id==="exceptions-interrupts"?page.locator("#ecall-write-saved"):page.locator("#positive-xi-value");
  for(const [edited,expected] of variants){
   await page.locator(".cm-content").fill(edited);await expect(result).toBeHidden();
   await page.locator("#run").click();await expect(result).toHaveText(expected,{timeout:60000});
   await page.locator("#continue").click();await expect(page.locator("#state-badge")).toHaveText("Finished",{timeout:60000});
  }
 }
 for(const [id,text] of [["elf-load-stack","Recorded historical mapped flags versus declared ELF flags"],["ecall-write","Recorded normal user write transition"],["timer-context-switch","Recorded positive CPU-bound example"]]){
  await page.goto("/lessons/"+id+"/");const block=page.locator(".xi-recorded");await block.locator(":scope > summary").press("Enter");
  await expect(block.getByText(text,{exact:true})).toBeVisible();await block.getByText("Exact recorded provenance",{exact:true}).press("Enter");
  await expect(block.getByText("Exact recorded log",{exact:true})).toBeVisible();
  await expect(block.getByText("Original evidence tree",{exact:true})).toBeVisible();
  await expect(block.getByText("Original acceptance review",{exact:true})).toBeVisible();
  await expect(page.locator("#chapter-live-step")).toBeHidden();
 }
});
