// Copyright © 2026 Christopher Snow
// Canonical pure Chapter VII activities. Expected readings are literal
// independent teaching vectors, not results from the production model.
import { expect, test } from "@playwright/test";
import { join } from "node:path";
import {readFile} from "node:fs/promises";
import { setTheme } from "./theme-control.js";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const releaseID=process.env.CHAPTER_SMOKE_RELEASE;
const exactMain="dc9ec80ba99a2899e52d07faa987cc7ee5fc3651";
const expectedCatalogue=JSON.parse(await readFile("expected-catalogue.json","utf8"));
test.beforeEach(async({request})=>{
 const response=await request.get(publicBase+"release.json",{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe(exactMain);expect(manifest.id).toBe(releaseID);
 expect(await (await request.get(publicBase+"releases/"+releaseID+"/release.json")).json()).toEqual(manifest);
 expect(await (await request.get(publicBase+"course/catalog.json")).json()).toEqual(expectedCatalogue);
 console.log("VII_PUBLISHED",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});
const field=(page,id)=>page.locator("#"+id);
const next=page=>field(page,"model-next");
const previous=page=>field(page,"model-prev");
const reset=page=>field(page,"model-reset");
const errors=new WeakMap(), workers=new WeakMap();

async function open(page,info,route){
  if(info.project.name==="phone") await page.setViewportSize({width:360,height:800});
  const pageErrors=[], workerURLs=[];
  errors.set(page,pageErrors);workers.set(page,workerURLs);
  page.on("pageerror",error=>pageErrors.push(error.message));
  page.on("worker",worker=>workerURLs.push(worker.url()));
  await page.goto(publicBase+"lessons/"+route+"/");
  await expect(page.locator('meta[name="gpu-release"]')).toHaveAttribute("content",releaseID);
  if(process.env.CHAPTER7_PURE_THEME) await setTheme(page,process.env.CHAPTER7_PURE_THEME);
  await expect(page.getByRole("heading",{name:"Conceptual model — not measured CPU timing",exact:true})).toBeVisible();
  await expect(page.locator("#workbench, #source, #run, #debug, #state-badge, #performance-trace")).toHaveCount(0);
  expect(await page.locator("#lesson-data").evaluate(el=>JSON.parse(el.textContent).id)).toBe(route);
  expect(await page.locator("#lesson-data").evaluate(el=>JSON.parse(el.textContent).kind)).toBe("conceptual-model");
  await expect(previous(page)).toBeDisabled();
  await expect(next(page)).toBeEnabled();
  await expect(field(page,"runner-summary")).toHaveText("Stopped");
}
async function press(button){
  await expect(button).toBeEnabled();
  await button.press("Enter");
}
async function reading(page,values){
  for(const [id,value] of Object.entries(values)) await expect(field(page,id)).toHaveText(String(value));
}
async function select(page,id,value){
  await field(page,id).selectOption(String(value));
  await expect(field(page,id)).toHaveValue(String(value));
  await expect(previous(page)).toBeDisabled();
}
async function finishSteps(page,length,stepId){
  for(let step=1;step<=length;step++){
    await press(next(page));
    await expect(field(page,stepId)).toHaveText(String(step));
  }
  await expect(next(page)).toBeDisabled();
}
async function geometry(page,info,label,ids){
  const g=await page.evaluate(ids=>({
    viewport:[innerWidth,innerHeight],overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
    boxes:ids.map(id=>{const r=document.getElementById(id).getBoundingClientRect();return {id,top:r.top,bottom:r.bottom,width:r.width};})
  }),["model-next",...ids]);
  console.log("CHAPTER7_PURE_GEOMETRY",JSON.stringify({label,...g}));
  expect(g.overflow).toBeLessThanOrEqual(0);
  const target=page.viewportSize();
  expect(g.viewport, "layout viewport must not zoom out to hide overflow").toEqual([target.width,target.height]);
  // Measure the viewport reached by the learner's normal keyboard action:
  // no test-side scroll to make a hidden result appear.
  for(const box of g.boxes){
    expect(box.width,box.id).toBeGreaterThan(0);
    expect(box.top,box.id).toBeGreaterThanOrEqual(0);
    expect(box.bottom,box.id).toBeLessThanOrEqual(g.viewport[1]);
  }
  const path=process.env.CHAPTER7_PURE_EVIDENCE_DIR
    ?join(process.env.CHAPTER7_PURE_EVIDENCE_DIR,label+"-"+info.project.name+"-"+(process.env.CHAPTER7_PURE_THEME??"default")+".png")
    :undefined;
  await info.attach(label,{body:await page.screenshot(path?{path}:{}),contentType:"image/png"});
}
async function completion(page){
  await expect(field(page,"lesson-complete")).not.toBeChecked();
  await field(page,"lesson-complete").check();
  await page.reload();
  await expect(field(page,"lesson-complete")).toBeChecked();
  await expect(previous(page)).toBeDisabled();
  await expect(field(page,"runner-summary")).toHaveText("Stopped");
  await field(page,"lesson-complete").uncheck();
}
test.afterEach(async({page})=>{
  expect(errors.get(page)??[]).toEqual([]);
  expect(workers.get(page)??[]).toEqual([]);
  expect(page.workers()).toHaveLength(0);
});

test("7.8 canonical write policy distinguishes dirty eviction, bypass, allocation and no final flush",async({page},info)=>{
  await open(page,info,"cache-write-policies");
  const legend=field(page,"write-prerequisites");
  await expect(legend).toBeVisible();
  for(const part of ["R/W = read/write","A fill reads a missing line","WB (write-back) writes a dirty line on eviction","WT (write-through) writes each store","WA fills on write miss","NWA bypasses on write miss","16-byte lines","four direct sets","aligned 8-byte accesses","no final flush"])await expect(legend).toContainText(part);
  expect(await legend.evaluate(node=>Boolean(node.compareDocumentPosition(document.getElementById("model-next"))&Node.DOCUMENT_POSITION_FOLLOWING))).toBeTruthy();
  const theme=process.env.CHAPTER7_PURE_THEME??"light";await setTheme(page,theme);
  await expect(field(page,"write-next")).toHaveText("W0");
  await press(next(page));
  await reading(page,{"write-access":"W0","write-hit":"Miss","write-fills":1,"write-writes":0});
  await expect(field(page,"write-resident")).toContainText("dirty");
  await press(next(page));
  await reading(page,{"write-access":"W8","write-hit":"Hit","write-fills":1,"write-writes":0});
  await press(next(page));
  await reading(page,{"write-access":"R64","write-hit":"Miss","write-fills":2,"write-writes":1});
  await expect(field(page,"write-eviction")).toContainText("Block 0");
  await expect(field(page,"write-eviction")).toContainText("dirty");
  await geometry(page,info,"write-dirty-eviction",["write-hit","write-eviction","write-writes"]);
  await press(previous(page));
  await reading(page,{"write-access":"W8","write-fills":1,"write-writes":0});
  await press(next(page));await press(next(page));
  await reading(page,{"write-fills":3,"write-writes":1,"write-next":"Finished"});
  await expect(field(page,"write-resident")).toContainText("Block 0 · tag 0 · clean");
  await expect(next(page)).toBeDisabled();
  await press(reset(page));
  await reading(page,{"write-step":0,"write-fills":0,"write-writes":0});
  // Distinct memory-transaction vectors in the issue, not a byte count or a
  // hidden implicit flush. Policy/stream choice clears the preceding history.
  for(const [stream,expectations] of [
    ["W0,W8,R64,R0",[[3,1],[3,2],[2,2]]],
    ["W0,W8",[[1,0],[1,2],[0,2]]],
    ["R0,W0,R64",[[2,1],[2,1],[2,1]]],
    ["R0,R64",[[2,0],[2,0],[2,0]]]
  ]){
    for(let i=0;i<expectations.length;i++){
      const policy=["wb-wa","wt-wa","wt-nwa"][i];
      const [fills,writes]=expectations[i];
      await press(reset(page));
      await select(page,"write-stream",stream);
      await select(page,"write-policy",policy);
      for(let step=0;step<stream.split(",").length;step++){
        await press(next(page));
        if(step===0&&policy==="wt-nwa"&&stream.startsWith("W")){
          await reading(page,{"write-hit":"Miss · bypass","write-resident":"Empty","write-fills":0,"write-writes":1});
        }
      }
      await expect(next(page)).toBeDisabled();
      await reading(page,{"write-fills":fills,"write-writes":writes});
      if(stream==="W0,W8"&&policy==="wb-wa") await expect(field(page,"write-resident")).toContainText("dirty");
      if(policy!=="wb-wa") await expect(field(page,"write-resident")).not.toContainText(/dirty/);
    }
  }
  if(info.project.name==="phone"){
    await setTheme(page,theme==="dark"?"light":"dark");
    await press(reset(page));await select(page,"write-stream","W0,W8,R64,R0");await select(page,"write-policy","wb-wa");
    await press(next(page));await press(next(page));await press(next(page));await reading(page,{"write-hit":"Miss","write-fills":2,"write-writes":1});
    await expect(field(page,"write-eviction")).toContainText("dirty");await geometry(page,info,"write-dirty-eviction-other-theme",["write-hit","write-eviction","write-writes"]);
    await press(reset(page));await select(page,"write-policy","wt-nwa");await press(next(page));await reading(page,{"write-hit":"Miss · bypass","write-resident":"Empty","write-fills":0,"write-writes":1});
    await geometry(page,info,"write-bypass-other-theme",["write-hit","write-fills","write-writes"]);
  }
  await completion(page);
});
