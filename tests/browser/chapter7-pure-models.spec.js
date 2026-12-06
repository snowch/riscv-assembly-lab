// Copyright © 2026 Christopher Snow
// Canonical pure Chapter VII activities. Expected readings are literal
// independent teaching vectors, not results from the production model.
import { expect, test } from "@playwright/test";
import { join } from "node:path";
import { setTheme } from "./theme-control.js";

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
  await page.goto("/lessons/"+route+"/");
  if(process.env.CHAPTER7_PURE_THEME) await setTheme(page,process.env.CHAPTER7_PURE_THEME);
  await expect(page.getByRole("heading",{name:"Conceptual model — not measured CPU timing",exact:true})).toBeVisible();
  await expect(page.locator("#source")).toHaveCount(1);
  await expect(page.locator("#run")).toBeEnabled();
  await expect(page.locator("#state-badge")).toHaveText("Ready");
  await expect(page.locator("#performance-trace")).toHaveCount(0);
  expect(await page.locator("#lesson-data").evaluate(el=>JSON.parse(el.textContent).id)).toBe(route);
  expect(await page.locator("#lesson-data").evaluate(el=>JSON.parse(el.textContent).softwareComparison)).toBe(true);
  await expect(previous(page)).toBeDisabled();
  await expect(next(page)).toBeEnabled();
  await expect(field(page,"state-badge")).toHaveText("Ready");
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
  await expect(field(page,"state-badge")).toHaveText("Ready");
  await field(page,"lesson-complete").uncheck();
}
test.afterEach(async({page})=>{
  expect(errors.get(page)??[]).toEqual([]);
  expect(workers.get(page)??[]).toEqual([]);
  expect(page.workers()).toHaveLength(0);
});

test("7.5 canonical predictor shows prediction before outcome, cold state and editable fresh strings",async({page},info)=>{
  await open(page,info,"branch-prediction-model");
  await select(page,"prediction-bits",2);
  const input=field(page,"prediction-outcomes");
  await input.fill("TTN");
  await reading(page,{"prediction-step":0,"prediction-state":0,"prediction-misses":0,"prediction-accuracy":"—"});
  const rows=[[0,"N","T","Miss",1,1],[1,"N","T","Miss",2,2],[2,"T","N","Miss",1,3]];
  for(let i=0;i<rows.length;i++){
    await press(next(page));
    const [before,guessed,actual,hit,state,misses]=rows[i];
    await reading(page,{"prediction-step":i+1,"prediction-before":before,"prediction-guessed":guessed,
      "prediction-actual":actual,"prediction-hit":hit,"prediction-state":state,"prediction-misses":misses});
    if(i===0) await geometry(page,info,"predictor-current",["prediction-guessed","prediction-actual","prediction-hit"]);
  }
  await expect(next(page)).toBeDisabled();
  await press(previous(page));
  await reading(page,{"prediction-step":2,"prediction-state":2,"prediction-misses":2});
  await press(reset(page));
  await reading(page,{"prediction-step":0,"prediction-state":0,"prediction-misses":0});
  await input.fill("X");
  await expect(input).toHaveAttribute("aria-invalid","true");
  await expect(field(page,"prediction-error")).toContainText("Use only T or N");
  await expect(next(page)).toBeDisabled();
  await input.fill("");
  await expect(input).toHaveAttribute("aria-invalid","false");
  await expect(next(page)).toBeDisabled();
  await reading(page,{"prediction-misses":0,"prediction-accuracy":"—"});
  for(const [pattern,one,two] of [["TTTNTTTNTTTN",6,5],["TNTNTNTN",8,4],["NNNN",0,0],["TTTT",1,2]]){
    await input.fill(pattern);
    for(const [bits,misses] of [[1,one],[2,two]]){
      await select(page,"prediction-bits",bits);
      await finishSteps(page,pattern.length,"prediction-step");
      await reading(page,{"prediction-misses":misses});
    }
  }
  await completion(page);
});

test("7.6 canonical locality shows current line byte range and fresh cold hit/miss choices",async({page},info)=>{
  await open(page,info,"memory-hierarchy-locality");
  const addresses=[0,8,16,24,0];
  const outcomes=["Miss","Hit","Miss","Hit","Hit"];
  for(let i=0;i<addresses.length;i++){
    await press(next(page));
    await reading(page,{"locality-step":i+1,"locality-address":addresses[i],
      "locality-start":Math.floor(addresses[i]/16)*16,"locality-hit":outcomes[i]});
    if(i===1){
      await expect(field(page,"locality-strip").locator("[data-active=true]")).toHaveText("8–15");
      await geometry(page,info,"locality-hit",["locality-start","locality-hit"]);
    }
  }
  await expect(next(page)).toBeDisabled();
  await reading(page,{"locality-hits":3,"locality-misses":2});
  await press(previous(page));
  await reading(page,{"locality-step":4,"locality-address":24,"locality-hits":2});
  await press(reset(page));
  await reading(page,{"locality-step":0,"locality-hits":0,"locality-misses":0});
  for(const [line,stream,hits,misses] of [[8,"0,8,16,24,0",1,4],[16,"0,16,32,48",0,4],
    [16,"8,0,8,0",3,1],[16,"15,16,17,15",2,2],[32,"0,8,16,24,0",4,1]]){
    // Reset even where the selected value is unchanged; changing either
    // explicit lesson choice must then begin from the cold state.
    await press(reset(page));
    await select(page,"locality-line",line);
    await select(page,"locality-stream",stream);
    await finishSteps(page,stream.split(",").length,"locality-step");
    await reading(page,{"locality-hits":hits,"locality-misses":misses});
  }
  await completion(page);
});

test("7.7 canonical cache displays selected set LRU, exact eviction and fresh mappings",async({page},info)=>{
  await open(page,info,"cache-mapping-lru");
  await expect(field(page,"cache-prerequisites")).toContainText("Block = floor(address/16)");
  await expect(field(page,"cache-next-label")).toHaveText("Next address:");
  await finishSteps(page,7,"cache-step");
  await reading(page,{"cache-hits":0,"cache-misses":7});
  await select(page,"cache-config","two-way");
  const rows=[[0,"Miss","[0]","None",0,1],[64,"Miss","[0, 2]","None",0,2],
    [0,"Hit","[2, 0]","None",1,2],[64,"Hit","[0, 2]","None",2,2],
    [32,"Miss","[2, 1]","Block 0 · tag 0",2,3],[0,"Miss","[1, 0]","Block 4 · tag 2",2,4],
    [64,"Miss","[0, 2]","Block 2 · tag 1",2,5]];
  for(let i=0;i<rows.length;i++){
    await press(next(page));
    const [address,outcome,tags,eviction,hits,misses]=rows[i];
    const block=Math.floor(address/16);
    await reading(page,{"cache-step":i+1,"cache-address":address,"cache-block":block,"cache-set":block%2,
      "cache-tag":Math.floor(block/2),"cache-outcome":outcome,"cache-residents":tags,"cache-eviction":eviction,
      "cache-hits":hits,"cache-misses":misses});
    if(i===4){
      await reading(page,{"cache-next-address":0});
      await press(previous(page));await reading(page,{"cache-address":64,"cache-eviction":"None","cache-misses":2});
      await press(next(page));await reading(page,{"cache-address":32,"cache-misses":3,"cache-eviction":"Block 0 · tag 0"});
      await geometry(page,info,"cache-current-eviction",["cache-outcome","cache-residents","cache-eviction"]);
    }
  }
  await expect(next(page)).toBeDisabled();
  await reading(page,{"cache-next-address":"Stream finished"});
  await press(reset(page));
  await reading(page,{"cache-step":0,"cache-hits":0,"cache-misses":0,"cache-residents":"[]"});
  for(const [stream,length,direct,two] of [["fresh",6,5,6],["four",8,4,4],["alternating",4,4,2]]){
    for(const [config,misses] of [["direct",direct],["two-way",two]]){
      await press(reset(page));
      await select(page,"cache-stream",stream);
      await select(page,"cache-config",config);
      await finishSteps(page,length,"cache-step");
      await reading(page,{"cache-hits":length-misses,"cache-misses":misses});
    }
  }
  await completion(page);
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
