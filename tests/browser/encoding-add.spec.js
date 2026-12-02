// Copyright © 2026 Christopher Snow
import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {fillSource,openTools} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {starter,exercise,exercises,sourceFor,bytesOf} from "../fixtures/encoding-add-cases.js";
const el=(page,id)=>page.locator("#"+id);
const reg=(page,id)=>page.locator(`[data-encoding-register="${id}"] [data-signed]`);
const fields=page=>page.locator("[data-encoding-field]");
const badge=page=>el(page,"state-badge");
const pause=page=>expect(badge(page)).toHaveText("Paused",{timeout:45000});
async function debug(page){await el(page,"debug").press("Enter");await pause(page);}
async function step(page){const before=await el(page,"encoding-current").textContent();await el(page,"step").press("Enter");await pause(page);await expect(el(page,"encoding-current")).not.toHaveText(before);}
async function finish(page){await el(page,"continue").press("Enter");await expect(badge(page)).toHaveText("Finished",{timeout:45000});await expect(el(page,"encoding-word")).toHaveText("—");await expect(el(page,"encoding-live")).toBeHidden();}
async function capture(page,moment,info){
  if(info.project.name!=="desktop")return;
  for(const width of [360,768,1024,1440]){
    await page.setViewportSize({width,height:1000});
    for(const theme of ["light","dark"]){
      await setTheme(page,theme);
      const geometry=await page.evaluate(()=>{
        const root=document.querySelector("#number-observation"),source=document.querySelector(".editor-panel"),toolbar=document.querySelector(".build-toolbar"),summary=document.querySelector("#chapter-live-step");
        const rect=node=>node.getBoundingClientRect();
        const fit=[...root.querySelectorAll("[data-encoding-field], [data-encoding-byte]")].every(node=>rect(node).left>=0&&rect(node).right<=innerWidth&&node.scrollWidth<=node.clientWidth+1);
        const bits=[...root.querySelectorAll("[data-bits]")].filter(node=>rect(node).height>0).map(node=>rect(node).top);
        return {aligned:bits.length?Math.max(...bits)-Math.min(...bits)<2:true,overflow:document.documentElement.scrollWidth>innerWidth,fit,right:rect(root).left>=rect(source).right-1,summary:rect(summary).height>0,summaryGap:rect(summary).top-rect(toolbar).bottom};
      });
      expect(geometry.overflow).toBe(false);expect(geometry.fit).toBe(true);
      if(width===1440){expect(geometry.right).toBe(true);expect(geometry.aligned).toBe(true);}
      if(width<1024){expect(geometry.summary).toBe(true);expect(geometry.summaryGap).toBeLessThan(100);}
      console.log("encoding",moment,width,theme,JSON.stringify(geometry));
      await page.screenshot({path:`.artifacts/chapter31-${moment}-${width}-${theme}.png`,fullPage:true});
    }
  }
}
test("actual linked R-format fields, keyboard selection, genuine step and unsupported SUB",async({page},info)=>{
  test.setTimeout(160000);
  await page.goto("/lessons/read-add-bits/");
  await expect(el(page,"source")).toHaveValue(starter);await expect(el(page,"focus-source")).toHaveAttribute("aria-pressed","false");
  await debug(page);await expect(el(page,"encoding-word")).toHaveText("0x006283b3");
  await expect(el(page,"chapter-live-step")).toContainText("word 0x006283b3");
  await expect(page.locator("[data-encoding-byte] dd")).toHaveText(["b3","83","62","00"]);
  await expect(fields(page).locator("[data-bits]")).toHaveText(["0000000","00110","00101","000","00111","0110011"]);
  await expect(reg(page,"t2")).toHaveText("99");const current=await el(page,"encoding-current").textContent();
  const field=page.locator('[data-encoding-field="rs1"]');await field.focus();await field.press("Enter");
  await expect(field).toHaveAttribute("aria-pressed","true");await expect(el(page,"encoding-selected")).toContainText("rs1 [19:15], 5 bits: 5 = x5 (t0)");
  await expect(fields(page).filter({has:page.locator("[data-selected]:visible")})).toHaveCount(1);
  await expect(el(page,"source")).toHaveValue(starter);await expect(el(page,"encoding-current")).toHaveText(current);
  await el(page,"focus-source").click();await expect(el(page,"source")).toHaveValue(starter);await expect(el(page,"encoding-word")).toHaveText("0x006283b3");await el(page,"focus-source").click();
  await capture(page,"before",info);
  await step(page);await expect(el(page,"encoding-step")).toBeVisible();
  await expect(el(page,"encoding-detail-title")).toContainText("Last captured ADD");
  await expect(el(page,"encoding-current")).toContainText("addi");
  await expect(el(page,"chapter-live-step")).toContainText("The current PC is now at ADDI. The captured ADD's bytes remain below.");
  await expect(el(page,"encoding-last-destination")).toContainText("0x0000000000000063 (99) → 0x000000000000000c (12)");
  for(const [r,v] of Object.entries({t0:7,t1:5,t2:12,t3:77,t4:55,zero:0}))await expect(reg(page,r)).toHaveText(String(v));
  const [from,to]=(await el(page,"encoding-last-pc").textContent()).split(" → ").map(BigInt);expect(to-from).toBe(4n);
  await capture(page,"after",info);await finish(page);
  await fillSource(page,starter.replace("add t2, t0, t1","sub t2, t0, t1"));await debug(page);
  await expect(el(page,"encoding-current")).toContainText("0x406283b3");await expect(el(page,"encoding-applicable")).toContainText("not applicable");await expect(el(page,"encoding-detail")).toBeHidden();
  await step(page);await expect(reg(page,"t2")).toHaveText("2");await expect(el(page,"encoding-step")).toBeHidden();
  await capture(page,"unsupported",info);await finish(page);
  await fillSource(page,starter.replace("add t2, t0, t1","add t2,t0,not_a_reg"));await el(page,"debug").click();await expect(badge(page)).toHaveText("Error",{timeout:45000});
  await expect(el(page,"diagnostic-lines")).toContainText(/illegal operands|not_a_reg/i);await expect(el(page,"encoding-word")).toHaveText("—");
  await page.locator(".cm-content").press("Control+z");await expect(el(page,"source")).toHaveValue(starter.replace("add t2, t0, t1","sub t2, t0, t1"));
  await el(page,"restore").click();await expect(el(page,"source")).toHaveValue(starter);await debug(page);
  await fillSource(page,starter+"\n# edited");await expect(badge(page)).toHaveText("Stopped",{timeout:45000});await expect(el(page,"encoding-word")).toHaveText("—");await expect(el(page,"chapter-live-step")).toBeHidden();
  await debug(page);await el(page,"stop").click();await expect(badge(page)).toHaveText("Stopped",{timeout:45000});await expect(el(page,"encoding-word")).toHaveText("—");
});
test("changed destination, fresh independent draft, exact export/import and persistence",async({page},info)=>{
  test.setTimeout(140000);await page.goto("/lessons/read-add-bits/");
  const edited=starter.replace("add t2, t0, t1","add t3, t0, t1");
  await fillSource(page,edited);await debug(page);await expect(el(page,"encoding-word")).toHaveText("0x00628e33");await step(page);await expect(reg(page,"t3")).toHaveText("12");await expect(reg(page,"t2")).toHaveText("99");await finish(page);
  await page.locator('[data-chapter-draft="exercise"]').first().click();await expect(el(page,"source")).toHaveValue(exercise);
  await debug(page);await expect(el(page,"encoding-word")).toHaveText("0x006283b3");await step(page);await expect(reg(page,"t2")).toHaveText("12");await finish(page);
  const c=exercises[1],correct=sourceFor(c,exercise);await fillSource(page,correct);await debug(page);
  await expect(el(page,"encoding-word")).toHaveText("0x00630eb3");await expect(page.locator("[data-encoding-byte] dd")).toHaveText(bytesOf(c.word).split(" "));
  await step(page);await expect(reg(page,"t4")).toHaveText("-8");await expect(reg(page,"t2")).toHaveText("99");await expect(reg(page,"t3")).toHaveText("77");await capture(page,"fresh-negative",info);await finish(page);
  const pending=page.waitForEvent("download");await page.getByRole("button",{name:"Download code",exact:true}).click();const exported=await readFile(await (await pending).path());expect(exported.toString()).toBe(correct);
  await page.locator('[data-chapter-draft="explore"]').first().click();await expect(el(page,"source")).toHaveValue(edited);await page.reload();await expect(el(page,"source")).toHaveValue(edited);
  await page.locator('[data-chapter-draft="exercise"]').first().click();await expect(el(page,"source")).toHaveValue(correct);
  if(info.project.name==="desktop"){
    const project=await page.context().newPage();await project.goto("/playground/");await openTools(project,"projects");
    const actions=project.locator(".project-actions");if(!(await actions.evaluate(node=>node.open)))await actions.locator(":scope > summary").click();
    const chooser=project.waitForEvent("filechooser");await project.locator("#import-file").click();await (await chooser).setFiles({name:"encoding.s",mimeType:"text/plain",buffer:exported});
    await expect(project.locator("#import-project-kind")).toHaveValue("program");await project.getByRole("button",{name:"Open imported project"}).click();await expect(el(project,"source")).toHaveValue(correct);
    const line=correct.split("\n").findIndex(text=>text==="inspect_result:")+2;await project.locator(`[data-breakpoint-line="${line}"]`).click();await debug(project);await openTools(project,"registers");await el(project,"reading").selectOption("signed");await expect(el(project,"t4-decimal")).toHaveText("-8");await project.locator("#continue").press("Enter");await expect(badge(project)).toHaveText("Finished",{timeout:45000});await project.close();
  }
});
test("saved packaged release decodes actual linked word offline",async({page,context},info)=>{
  test.skip(info.project.name!=="desktop","One portable release covers these files.");test.setTimeout(180000);
  const root=path.resolve(".build/site"),mimes={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".css":"text/css",".wasm":"application/wasm"};
  const server=http.createServer(async(req,res)=>{try{const name=new URL(req.url,"http://local").pathname;const file=name.endsWith("/")?name+"index.html":name;res.setHeader("Content-Type",mimes[path.extname(file)]??"application/octet-stream");res.end(await readFile(path.join(root,file)));}catch{res.statusCode=404;res.end();}});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const base="http://127.0.0.1:"+server.address().port;
  try{
    await page.goto(base+"/");await el(page,"app-status-open").click();await el(page,"download-update").click();await expect(el(page,"version-status")).toContainText("Downloaded and ready",{timeout:120000});await context.setOffline(true);
    await page.goto(base+"/lessons/read-add-bits/");await el(page,"debug").click();await expect(el(page,"runner-intro")).toBeVisible();await el(page,"runner-intro").locator("[data-continue]").click();await pause(page);
    await expect(el(page,"encoding-word")).toHaveText("0x006283b3");await step(page);await expect(reg(page,"t2")).toHaveText("12");await capture(page,"saved-offline",info);await finish(page);
  }finally{await context.setOffline(false);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
