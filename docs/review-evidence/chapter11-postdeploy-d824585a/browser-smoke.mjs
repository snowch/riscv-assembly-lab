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
 await page.goto(base);
 const catalogue=await page.evaluate(async()=>await(await fetch("course/catalog.json")).json());
 expect(catalogue).toHaveLength(124);expect(catalogue.filter(x=>x.module==="chapter-11").map(x=>x.id)).toEqual(routes);
 for(const retired of ["system-calls","elf-entry","memory-protection"])expect(catalogue.some(x=>x.id===retired)).toBe(false);
 console.log("PUBLISHED_XI",JSON.stringify({commit,release,routes}));
 for(const [i,route] of routes.entries()){
  await open(route);
  if(i===5){
   await expect(page.getByText("Conceptual page table, not actual guest.",{exact:false})).toBeVisible();
   await expect(page.locator("#workbench,#run,#debug,#source")).toHaveCount(0);
   for(let j=0;j<4;j++)await id("sv39-next").press("Enter");
   await expect(id("sv39-status")).toHaveText("Model PA 0xabc567 · 4 KiB leaf.");
   console.log("CONCEPTUAL_ONLY",JSON.stringify({route,result:await id("sv39-status").textContent(),noCPU:true}));await screenshot("sv39-model");continue;
  }
  if(i===7){
   await expect(page.getByText("Model counters, not hardware measurements.",{exact:false})).toBeVisible();
   await expect(page.locator("#workbench,#run,#debug,#source")).toHaveCount(0);
   for(let j=0;j<6;j++)await id("tlb-next").press("Enter");
   await expect(id("tlb-current")).toContainText("Miss · ASID 0: VA 0x41234568 → PA 0xdef568");
   await expect(id("tlb-hits")).toHaveText("Hits: 2");await expect(id("tlb-misses")).toHaveText("Misses: 2");
   console.log("CONCEPTUAL_ONLY",JSON.stringify({route,result:await id("tlb-current").textContent(),hits:await id("tlb-hits").textContent(),misses:await id("tlb-misses").textContent(),noCPU:true}));await screenshot("tlb-model");continue;
  }
  const want=await source(files[i]);
  if(i===0){
   await paused(want);await expect(id("positive-xi-value")).toHaveText("Actual t2 23");
   console.log("ACTUAL_USER",JSON.stringify({route,value:await id("positive-xi-value").textContent(),source:sha(want)}));await screenshot(route);
   await classification(route,"Conceptual privilege classification");await finish();
  }else if(i===1){
   await paused(want);
   await expect(id("elf-stack-result")).toBeVisible();
   const initial=await id("elf-stack-initial").textContent(),current=await id("elf-stack-current").textContent();
   expect(BigInt(initial)%16n).toBe(0n);expect(current).toBe(initial);
   await expect(id("elf-stack-entry")).toHaveText(await id("elf-stack-declared-entry").textContent());
   await expect(id("elf-stack-saved")).toHaveText(initial);
   await expect(id("elf-stack-align")).toHaveText("0");
   await expect(id("elf-stack-bytes")).toHaveText("88 77 66 55 44 33 22 11");
   await expect(id("elf-stack-detail")).toContainText("ELF declarations only, not observed mapped permissions");
   console.log("ACTUAL_ELF_STACK",JSON.stringify({initial,current,entry:await id("elf-stack-entry").textContent(),bytes:await id("elf-stack-bytes").textContent(),identity:await identity("elf-stack",want)}));await screenshot(route);await finish();
  }else if(i===2||i===3){
   await ordinaryWrite(want,3,"Hi\n",route);
   if(i===3){await classification(route,"Conceptual exception and interrupt classification");}
   await finish();
  }else if(i===4){
   await paused(want);await expect(id("process-status")).toHaveText("inspect_result — actual user checkpoint");
   await expect(id("process-registers")).toHaveText("s0 17 · s1 29");
   await expect(id("process-wait")).toHaveText(/^s2 (\d+) · s3 \1 · equal positive values$/);
   await expect(id("process-history-note")).toContainText("No child checkpoint captured");
   console.log("ACTUAL_PROCESS",JSON.stringify({registers:await id("process-registers").textContent(),literal:await id("process-wait").textContent(),history:await id("process-history").textContent(),identity:await identity("process",want)}));await screenshot(route);await finish();
  }else if(i===6){
   await paused(want);await expect(id("positive-xi-value")).toHaveText("Actual a4 value 5");
   console.log("ACTUAL_BOUNDED_ARRAY",JSON.stringify({value:await id("positive-xi-value").textContent(),source:sha(want)}));await screenshot(route);
   await classification(route,"Conceptual permission classification");await finish();
  }else{
   const ref=page.locator('[data-chapter-draft="reference"]').filter({visible:true}).first();
   await expect(ref).toBeDisabled();
   // Known ordinary allocated starter attempt, then exact known correction.
   await ascii(want,"00 00 00 00 00 00",6,null,"attempt");
   await expect(ref).toBeEnabled();await id("stop").click();await expect(id("state-badge")).toHaveText("Stopped");
   const repaired=await source("ascii-uppercase-reference.s");
   await page.locator(".cm-content").fill(repaired);
   await ascii(repaired,"41 5a 30 39 21 0a",6,"AZ09!\n","repaired");
   await finish();await download("online-ascii-repaired",repaired);
  }
 }
 await page.goto(base);await id("app-status-open").click();await id("download-update").click();
 await expect(id("version-status")).toContainText("Downloaded and ready",{timeout:180000});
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
 expect(errors).toEqual([]);console.log("PUBLIC_XI_BROWSER_PASS");
}finally{await context.setOffline(false).catch(()=>{});await context.close();await browser.close();}
