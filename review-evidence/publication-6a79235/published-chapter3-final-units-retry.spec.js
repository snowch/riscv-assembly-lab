// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource,openTools} from "./editor-helpers.js";
import {chooseChapterBreakpoint} from "./chapter2-actions.js";
import {multicycleStarter,multicycleFresh,sourceFor as datapathSource} from "../fixtures/datapath-cases.js";
import {starter as loopStarter,sourceFor as loopSource,worked as loopWorked,fresh as loopFresh} from "../fixtures/independent-loop-cases.js";


const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("6a79235a3201afebf4a8d0a53506896dd5f84717");
 expect(manifest.id).toBe("9d62b368dc0fd1932528006dae94ba631c3faa1f2448650620f445195b7ea41a");
 expect(manifest.files).toHaveLength(371);
 console.log("PUBLISHED_CHAPTER3_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});

const multicycle="/lessons/multi-cycle-execution/";
const loop="/lessons/independent-loop-decode/";
const id=(page,name)=>page.locator("#"+name);
const result=page=>page.locator('[data-live-step="destination"]');
async function pause(page){await expect(id(page,"state-badge")).toHaveText("Paused",{timeout:45000});}
async function start(page,firstUse=false){
 await page.getByRole("button",{name:"Start debugging",exact:true}).click();
 if(firstUse){await expect(id(page,"runner-intro")).toBeVisible();await id(page,"runner-intro").locator("[data-continue]").click();}
 await pause(page);
}
async function step(page){await id(page,"step").click();await pause(page);}
async function finish(page){await id(page,"continue").click();await expect(id(page,"state-badge")).toHaveText("Finished",{timeout:45000});}

test("3.8 and 3.9 actual saved release offline model and trace",async({page,context},info)=>{
 test.skip(info.project.name!=="desktop","One exact packaged offline replay");test.setTimeout(240000);
 page.on("requestfailed",r=>console.log("PUBLIC_DOWNLOAD_REQUEST_FAILED",r.url(),r.failure()));
 page.on("response",r=>{if(r.status()>=500)console.log("PUBLIC_HTTP",r.status(),r.url());});
 const base=publicBase;
 try{
  await page.goto(base);await id(page,"app-status-open").click();await id(page,"download-update").click();
  await expect(id(page,"version-status")).toHaveText(/Downloaded and ready|Download paused/,{timeout:120000});
  if((await id(page,"version-status").textContent()).includes("Download paused")){
    console.log("PUBLIC_DOWNLOAD_RESUME","Actual paused status; reload online to resume persisted download");
    await page.reload(); await id(page,"app-status-open").click();
  }
  await expect(id(page,"version-status")).toContainText("Downloaded and ready",{timeout:120000});
  await context.setOffline(true);await page.goto(publicURL(multicycle));
  await expect(id(page,"source")).toHaveValue(multicycleStarter);await start(page);
  await page.getByRole("link",{name:"Detailed actual observations",exact:true}).press("Enter");
  await page.locator("[data-fetch-stage]:visible").nth(2).press("Enter");
  await expect(id(page,"cycle-commit")).toContainText("No destination write yet");
  await page.locator("[data-fetch-stage]:visible").nth(3).press("Enter");
  await id(page,"fetch-return-step").press("Enter");await step(page);await expect(result(page)).toContainText("Actual t3 = 12");
  await id(page,"stop").click();await page.goto(publicURL(loop));
  await expect(id(page,"source")).toHaveValue(loopStarter);await start(page);
  await step(page);await expect(id(page,"loop-trace-count")).toHaveText("1 captured loop-region step");
  await step(page);await expect(id(page,"loop-actual-trace")).toContainText("t2: 0 → -4");
  await id(page,"stop").click();
  const repaired=loopSource(loopWorked,true);await fillSource(page,repaired);
  await chooseChapterBreakpoint(page,"chapter-breakpoint");await start(page);
  await expect(result(page)).toContainText("t2 = 12");await finish(page);
  await page.screenshot({path:".artifacts/published71-offline-loop.png"});
  console.log("FINAL_UNITS_OFFLINE",JSON.stringify({multicycleAdd:12,faultyLoopFirst:-4,repairedLoop:12}));
 }finally{
  await context.setOffline(false).catch(()=>{});

 }
});

test.describe("final units cancellation, folding and undo",()=>{
 test.use({serviceWorkers:"block"});
 for(const [route,starter,edited,hidden] of [
  [multicycle,multicycleStarter,datapathSource(multicycleFresh[1],"bne"),"fetch-live"],
  [loop,loopStarter,loopSource(loopWorked,true),"loop-prediction"],
 ]){
  test("cancel actual preparation and restart "+route,async({page})=>{
   test.setTimeout(120000);await page.emulateMedia({reducedMotion:"reduce"});
   await page.addInitScript(()=>{window.SharedWorker=undefined;});
   const requested=Promise.withResolvers(),release=Promise.withResolvers();
   await page.route("**/as-new.wasm",async route=>{requested.resolve();await release.promise;await route.continue().catch(()=>{});});
   const workers=[];page.on("worker",w=>{if(new URL(w.url()).pathname.endsWith("/course/worker.js"))workers.push(w);});
   await page.goto(publicURL(route));await page.getByRole("button",{name:"Start debugging",exact:true}).click();
   try{
    await requested.promise;await id(page,"stop").click({timeout:15000});await expect(id(page,"state-badge")).toHaveText("Stopped");
    await expect(id(page,hidden)).toBeHidden();
   }finally{release.resolve();}
   expect(workers).toHaveLength(0);
   await fillSource(page,edited);await start(page);await step(page);
   if(route===multicycle)await expect(result(page)).toContainText("Actual t3 = 9");else await expect(id(page,"loop-trace-count")).toHaveText("1 captured loop-region step");
   expect(workers).toHaveLength(1);await id(page,"stop").click();
   await id(page,"focus-source").click();await expect(id(page,"source")).toHaveValue(edited);
   await id(page,"focus-source").click();await expect(id(page,"source")).toHaveValue(edited);
   const restore=page.getByRole("button",{name:"Restore starter",exact:true});
   if(!(await restore.isVisible()))await id(page,"workspace-tools-toggle").click();
   await restore.click();await expect(id(page,"source")).toHaveValue(starter);
   await page.getByRole("button",{name:"Undo restore",exact:true}).click();await expect(id(page,"source")).toHaveValue(edited);
   await start(page);await step(page);await id(page,"stop").click();
   console.log("FINAL_UNIT_CANCEL",route);
  });
 }
});

test("3.9 complete edited source download and actual imported Playground result",async({page})=>{
 test.setTimeout(120000);await page.goto(publicURL(loop));
 const edited=loopSource(loopFresh[2],true);await fillSource(page,edited);
 const pending=page.waitForEvent("download");await page.getByRole("button",{name:"Download code",exact:true}).click();
 const bytes=await readFile(await(await pending).path());expect(bytes.toString()).toBe(edited);
 await page.goto(publicURL("/playground/"));await openTools(page,"projects");
 const menu=page.locator(".project-actions");if(!(await menu.evaluate(node=>node.open)))await menu.locator(":scope > summary").click();
 const chooser=page.waitForEvent("filechooser");await id(page,"import-file").click();
 await(await chooser).setFiles({name:"loop.s",mimeType:"text/plain",buffer:bytes});
 await expect(id(page,"import-project-kind")).toHaveValue("program");
 await page.getByRole("button",{name:"Open imported project"}).click();
 await expect(id(page,"source")).toHaveValue(edited);await expect(id(page,"complete-source")).toHaveText(edited);
 const line=edited.split("\n").findIndex(row=>row.trim()==="inspect_result:")+2;
 await page.locator('[data-breakpoint-line="'+line+'"]').click();await id(page,"debug").click();await pause(page);
 await openTools(page,"registers");
 for(const [register,value] of Object.entries({t0:0,t1:5,t2:20}))await expect(id(page,register+"-decimal")).toHaveText(String(value));
 await finish(page);console.log("IMPORTED_LOOP",JSON.stringify({count:0,increment:5,result:20}));
});
