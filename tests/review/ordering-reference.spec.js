// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {mkdir} from "node:fs/promises";
import { setTheme } from "../browser/theme-control.js";
const profiles=[[360,800],[768,1000],[1024,900],[1440,1000]];
const evidence=process.env.ORDERING_EVIDENCE;
async function prepare(page,id,width,height,theme){
 await page.setViewportSize({width,height});
 await page.goto("/lessons/"+id+"/");
 await setTheme(page,theme);
 const model=page.locator("#ordering-model");
 await expect(model).toBeVisible();
 await expect(model.getByRole("button",{name:/run|step|debug/i})).toHaveCount(0);
 await expect(page.locator("#workbench")).toHaveCount(0);
 await expect(page.locator("#ordering-back")).toBeDisabled();
 return model;
}
async function measured(page,action,result,label,width,height,theme){
 const geo=await page.evaluate(({action,result})=>{
  const target=document.querySelector(action),a=(target.closest("label")??target).getBoundingClientRect(),r=document.querySelector(result).getBoundingClientRect(),table=document.querySelector("#ordering-model table:has(thead)").getBoundingClientRect();
  return {actionTop:a.top,action:a.bottom,resultTop:r.top,result:r.bottom,tableBottom:table.bottom,width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth};
 },{action,result});
 console.log(label,theme,JSON.stringify(geo));
 expect(geo.width).toBe(width);expect(geo.height).toBe(height);expect(geo.overflow).toBe(0);
 expect(geo.actionTop).toBeGreaterThanOrEqual(0);expect(geo.action).toBeLessThanOrEqual(height);
 expect(geo.resultTop).toBeGreaterThanOrEqual(0);expect(geo.result).toBeLessThanOrEqual(height);expect(geo.tableBottom).toBeLessThanOrEqual(height);
 if(evidence){await mkdir(evidence,{recursive:true});await page.screenshot({path:`${evidence}/${label}-${width}-${theme}.png`});}
}
test("10.5 actual opt-in route: exact allowed observations, both fences, reversed stores and fresh cases",async({page})=>{
 for(const [width,height] of profiles)for(const theme of ["light","dark"]){
  const model=await prepare(page,"rvwmo-message-passing",width,height,theme);
  await expect(page.getByText("Conceptual model, not a CPU run.",{exact:false})).toBeVisible();
  const outcomes=model.locator("#message-outcomes"),producer=model.locator("#producer-fence"),consumer=model.locator("#consumer-fence");
  await expect(outcomes.locator("tr")).toHaveText(["0Not readAllowed","10Allowed","142Allowed"]);
  await producer.press("Space");await expect(outcomes.locator("tr").nth(1)).toHaveText(/Allowed/);
  await consumer.press("Space");await expect(outcomes.locator("tr").nth(1)).toHaveText(/Forbidden/);
  await expect(model.locator("#ordering-status")).toContainText("forbidden");
  await measured(page,"#consumer-fence","#ordering-status","message",width,height,theme);
  await model.locator("#message-data").selectOption("-7");await expect(outcomes.locator("tr").last()).toHaveText(/-7Allowed/);
  await model.locator("#message-data").selectOption("99");await expect(outcomes.locator("tr").last()).toHaveText(/99Allowed/);
  await model.locator("#message-order").selectOption("flag");await expect(outcomes.locator("tr").nth(1)).toHaveText(/Allowed/);
  await model.locator("#ordering-back").press("Enter");await expect(outcomes.locator("tr").nth(1)).toHaveText(/Forbidden/);
  await model.getByText("Program order and reads-from",{exact:true}).click();await expect(model.locator("#message-writer")).toHaveText("W data=99 → fence rw,w → W flag=1");await expect(model.locator("#message-reader")).toContainText("fence r,rw");await expect(model.getByText("This simplified model is not a complete RVWMO enumerator or a promise about QEMU.",{exact:false})).toBeVisible();
  await model.getByText("Program order and reads-from",{exact:true}).click();
  await model.locator("#ordering-reset").press("Enter");await expect(outcomes.locator("tr").nth(1)).toHaveText(/Allowed/);await expect(model.locator("#message-data")).toHaveValue("42");await expect(model.locator("#ordering-back")).toBeDisabled();
 }
});
test("10.6 actual opt-in route: separate observer orders, stale read forbidden, back/reset",async({page})=>{
 for(const [width,height] of profiles)for(const theme of ["light","dark"]){
  const model=await prepare(page,"coherence-consistency",width,height,theme);
  const views=model.locator("#coherence-views"),input=model.locator("#coherence-observer");
  const read=async(address,value)=>model.getByRole("button",{name:`Read ${address}=${value}`,exact:true}).press("Enter");
  await read("X",1);await read("Y",0);await input.selectOption("1");await read("Y",1);await read("X",0);
  await expect(views.locator("tr").nth(0)).toHaveText("A10");await expect(views.locator("tr").nth(1)).toHaveText("B01");
  await input.selectOption("0");await read("X",2);await read("X",1);
  await expect(model.locator("#ordering-status")).toContainText("forbidden after X=2");
  await expect(views.locator("tr").nth(0)).toHaveText("A1 → 20");
  await measured(page,'[data-address="X"][data-value="1"]',"#ordering-status","coherence",width,height,theme);
  await model.locator("#ordering-back").press("Enter");await expect(model.locator("#ordering-status")).toContainText("read X=2 — allowed");
  await model.locator("#ordering-back").press("Enter");await expect(views.locator("tr").nth(0)).toHaveText("A10");
  await input.selectOption("1");await read("Y",0);await expect(model.locator("#ordering-status")).toContainText("forbidden after Y=1");
  await model.getByText("Read timeline",{exact:true}).click();await expect(model.locator("#coherence-timeline li")).toHaveCount(5);
  await model.getByText("Read timeline",{exact:true}).click();
  await model.locator("#ordering-reset").press("Enter");await expect(views.locator("tr").nth(0)).toHaveText("A——");await expect(views.locator("tr").nth(1)).toHaveText("B——");await expect(input).toHaveValue("0");
 }
});
