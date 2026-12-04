import {chromium,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const root=new URL(".",import.meta.url).pathname,base="https://snowch.github.io/riscv-assembly-lab/";
const commit=process.env.EXPECTED_COMMIT,release="0bf67a67103ceb6fda523f27ed20aa46a5c57ef0279f84b06133ba2adc8f9079";
if(!/^[0-9a-f]{40}$/.test(commit??""))throw Error("Set exact independently merged XI main SHA after successful deployment.");
const manifest=JSON.parse(execFileSync("curl",["-fsSL","--max-time","30",base+"release.json"],{encoding:"utf8"}));
expect(manifest.commit).toBe(commit);expect(manifest.id).toBe(release);
expect(manifest.files).toEqual(JSON.parse(await readFile(root+"expected-release.json","utf8")).files);
const browser=await chromium.launch({headless:true,executablePath:"/usr/bin/chromium",args:["--disable-dev-shm-usage"]});
const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,storageState:{cookies:[],origins:[{origin:new URL(base).origin,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}});
const page=await context.newPage();page.setDefaultTimeout(20000);
const errors=[];page.on("pageerror",e=>errors.push(e.message));
const id=n=>page.locator("#"+n),live=k=>page.locator('[data-live-step="'+k+'"]'),sha=s=>createHash("sha256").update(s).digest("hex");
const routes=["privilege-csr","elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch","sv39-page-walk","guard-page-fault","tlb-sfence","ascii-uppercase"];
const files=["privilege-csr-repair.s","elf-load-stack.s","ecall-write.s","ecall-write.s","timer-context-switch.s",null,"ordinary-array-load.s",null,"ascii-uppercase.s"];
const source=async(name)=>readFile(root+"expected-sources/"+name,"utf8");
async function open(route){
 await page.goto(base+"lessons/"+route+"/");
 await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 11 — Operating systems");
}
async function paused(want){
 await expect(id("source")).toHaveValue(want);
 await expect(id("run")).toBeEnabled();await id("run").click();
 await expect(id("state-badge")).toHaveText("Paused",{timeout:60000});
}
async function finish(){
 await id("continue").click();await expect(id("state-badge")).toHaveText("Finished",{timeout:60000});
 await expect(id("chapter-live-step")).toBeHidden();
}
async function identity(prefix,want){
 await expect(id(prefix+"-source-hash")).toHaveText(sha(want));
 await expect(id(prefix+"-elf-hash")).toHaveText(/^[0-9a-f]{64}$/);
 return {source:await id(prefix+"-source-hash").textContent(),elf:await id(prefix+"-elf-hash").textContent()};
}
async function screenshot(label){await page.screenshot({path:root+"published-"+label+".png"});}
async function classification(route,heading){
 const model=page.locator(".xi-classification:not(.xi-recorded)");
 await expect(model.getByRole("heading")).toHaveText(heading);await expect(model.locator("table")).toBeVisible();
 await model.getByText("Check your classification",{exact:true}).press("Enter");
 await model.getByText("Reveal answer",{exact:true}).press("Enter");
 await expect(model.locator("details[open] details[open] p")).toBeVisible();
 console.log("CONCEPTUAL_CLASSIFICATION",JSON.stringify({route,heading,answer:await model.locator("details[open] details[open] p").textContent()}));
}
async function ordinaryWrite(want,count,stdout,mode){
 await paused(want);
 await expect(id("ecall-write-saved")).toHaveText("Actual s0 "+count);
 await expect(id("ecall-write-return")).toHaveText("Actual a0 "+count);
 await expect(id("ecall-write-output")).toHaveText(stdout);
 console.log("ACTUAL_WRITE",JSON.stringify({mode,s0:await id("ecall-write-saved").textContent(),a0:await id("ecall-write-return").textContent(),stdout,identity:await identity("ecall-write",want)}));
 await screenshot("write-"+mode);
}
async function ascii(want,hex,count,stdout,mode){
 await paused(want);
 await expect(id("ascii-output-bytes")).toHaveText(hex);
 await expect(id("ascii-output-count")).toHaveText(String(count));
 await expect(id("ascii-output-a0")).toHaveText(String(count));
 await expect(live("destination")).toContainText("Actual s0 "+count+" · a0 "+count);
 if(stdout!==null)await expect(id("ascii-terminal-text")).toHaveText(stdout);
 console.log("ACTUAL_ASCII",JSON.stringify({mode,hex,count,stdout,currentSource:sha(want),result:await live("destination").textContent()}));
 await screenshot("ascii-"+mode);
}
async function download(label,want){
 if(!await id("download").isVisible())await page.getByRole("button",{name:"Tools",exact:true}).click();
 const pending=page.waitForEvent("download");await id("download").click();const d=await pending;
 const path=root+label+".s";await d.saveAs(path);
 const bytes=await readFile(path);expect(bytes.toString()).toBe(want);
 console.log("EXACT_DOWNLOAD",JSON.stringify({label,sha256:sha(bytes),bytes:bytes.length}));
}
try{
 await page.goto(base);await id("app-status-open").click();
 for(let attempt=1;attempt<=4;attempt++){
  await id("download-update").click();
  await page.waitForFunction(()=>{const s=document.querySelector("#version-status")?.textContent??"";return s.includes("Downloaded and ready")||s.includes("Download paused");},null,{timeout:180000});
  const status=await id("version-status").innerText();
  console.log("OFFLINE_INSTALL_ATTEMPT",JSON.stringify({attempt,status,details:await page.locator("dialog[open]").innerText().catch(()=>""),action:await id("download-update").textContent()}));
  if(status.includes("Downloaded and ready"))break;
  if(attempt===4)throw Error("Installed offline release remains paused after normal learner retry");
  await expect(id("download-update")).toBeEnabled();
 }
 await expect(id("version-status")).toContainText("Downloaded and ready");
 console.log("OFFLINE_READY",await id("version-status").innerText());await context.setOffline(true);
 await page.goto(base+"lessons/shared-counter-repair/");
 for(const [i,route] of routes.entries()){
  await page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
  await expect(page).toHaveURL(new RegExp("/lessons/"+route+"/$"));
  expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  if(files[i]){
   await expect(id("run")).toBeEnabled();
   if(i!==8)await expect(id("source")).toHaveValue(await source(files[i]));
  }else await expect(page.locator("#run,#debug,#step")).toHaveCount(0);
  console.log("OFFLINE_ROUTE",route);
  if(i===2){
   const edited=(await source("ecall-write.s")).replace('.ascii "Hi\\n"','.ascii "A\\n"').replace("li a2,3","li a2,2");
   await page.locator(".cm-content").fill(edited);await ordinaryWrite(edited,2,"A\n","offline-fresh");await finish();await download("offline-write",edited);
  }
  if(i===8){
   const edited=(await source("ascii-uppercase-reference.s")).replace('.ascii "aZ09!\\n"','.ascii "abc"');
   await page.locator(".cm-content").fill(edited);await ascii(edited,"41 42 43",3,"ABC","offline-fresh");await finish();await download("offline-ascii",edited);
  }
 }
 await page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
 await expect(page).toHaveURL(/\/lessons\/addition-wraps\/$/);
 expect(errors).toEqual([]);console.log("PUBLIC_XI_OFFLINE_PASS");
}finally{await context.setOffline(false).catch(()=>{});await context.close();await browser.close();}
