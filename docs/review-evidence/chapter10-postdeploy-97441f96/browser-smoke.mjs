import {chromium,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readProjectArchive} from "/dev/shm/chapter10-reference-delivery/site/course/project-workspace.js";
const root=new URL(".",import.meta.url).pathname,base="https://snowch.github.io/riscv-assembly-lab/";
const commit=process.env.EXPECTED_COMMIT,release="b796b9591158f32683a78673792ed8a93e975fdd89296e3041223ece29168537";
if(!/^[0-9a-f]{40}$/.test(commit??""))throw Error("Set exact independently merged X main SHA after successful deployment.");
// Guard before launching a browser: never open X routes until actual deployed identity.
const publicManifest=JSON.parse(execFileSync("curl",["-fsSL","--max-time","30",base+"release.json"],{encoding:"utf8"}));
expect(publicManifest.commit).toBe(commit);expect(publicManifest.id).toBe(release);
expect(publicManifest.files).toEqual(JSON.parse(await readFile(root+"expected-release.json","utf8")).files);
const browser=await chromium.launch({headless:true,executablePath:"/usr/bin/chromium",args:["--disable-dev-shm-usage"]});
const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,storageState:{cookies:[],origins:[{origin:new URL(base).origin,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}});
const page=await context.newPage();page.setDefaultTimeout(20000);
const errors=[];page.on("pageerror",e=>errors.push(e.message));
const id=n=>page.locator("#"+n),live=k=>page.locator('[data-live-step="'+k+'"]');
const routes=["two-harts-shared-word","reservation-retry","atomic-add","lock-acquire-release","rvwmo-message-passing","coherence-consistency","fence-i-local","shared-counter-repair"];
const source=async(route,name="lesson.s")=>readFile(root+"expected-sources/"+route+"/"+name,"utf8");
async function open(route){
 await page.goto(base+"lessons/"+route+"/");
 await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 10 — Harts and atomics");
}
async function pair(route,n,pattern,mode="online",lock=false){
 await expect(id("run")).toBeEnabled();await id("run").click();
 await expect(id("state-badge")).toHaveText("Paused",{timeout:60000});
 await expect(live("destination")).toHaveText("Shared counter "+n+(lock?" · Lock 0":""),{timeout:60000});
 await expect(live("destination")).toBeVisible();
 await expect(id("pair-memory")).toContainText("done words (32 bits each): H0 1 · H1 1");
 const memory=await id("pair-memory").textContent(),rows=await id("pair-events").locator("li").allTextContents();
 expect(rows.join(" ")).toMatch(pattern);
 console.log("ACTUAL_PAIR",JSON.stringify({route,mode,result:await live("destination").textContent(),memory,rows}));
 await page.screenshot({path:root+"published-"+route+"-"+mode+".png"});
 await id("continue").click();await expect(id("state-badge")).toHaveText("Finished",{timeout:60000});
 await expect(id("chapter-live-step")).toBeHidden();
}
async function fence(value,mode){
 await expect(id("project-hart-count")).toHaveValue("1");
 await expect(page.locator(".static-fence-concept")).toContainText("Conceptual, not a measured cache model");
 await id("run").click();await expect(id("state-badge")).toHaveText("Paused",{timeout:60000});
 await expect(live("destination")).toHaveText("Actual s0 7 · s1 "+value);
 await expect(live("last")).toHaveText("Linked FENCE.I (not a trace)");
 await expect(id("continue")).toBeHidden();await expect(id("step")).toBeDisabled();
 await page.getByRole("link",{name:"Actual linked instructions",exact:true}).click();
 await expect(id("static-fence-first")).toContainText(/addi.*7/);await expect(id("static-fence-second")).toContainText(new RegExp("addi.*"+value+"\\b"));await expect(id("static-fence-fence")).toContainText("fence.i");
 console.log("STATIC_FENCE",JSON.stringify({mode,result:await live("destination").textContent(),first:await id("static-fence-first").textContent(),second:await id("static-fence-second").textContent(),fence:await id("static-fence-fence").textContent(),held:true}));
 await page.screenshot({path:root+"published-static-fence-"+mode+".png"});
 // Do not execute the held terminal self-loop; Stop ends the actual run.
 await id("stop").click();await expect(id("state-badge")).toHaveText("Stopped");
}
async function model(route){
 await expect(id("ordering-model")).toBeVisible();await expect(page.locator("#run,#debug,#step")).toHaveCount(0);await expect(id("workbench")).toHaveCount(0);
 if(route==="rvwmo-message-passing"){
  await expect(page.getByText("Conceptual model, not a CPU run.",{exact:false})).toBeVisible();
  await id("producer-fence").press("Space");await id("consumer-fence").press("Space");
  await expect(id("message-outcomes").locator("tr").nth(1)).toHaveText(/Forbidden/);
 }else{
  for(const [address,v] of [["X",1],["Y",0]])await id("ordering-model").getByRole("button",{name:"Read "+address+"="+v,exact:true}).press("Enter");
  await id("coherence-observer").selectOption("1");
  for(const [address,v] of [["Y",1],["X",0]])await id("ordering-model").getByRole("button",{name:"Read "+address+"="+v,exact:true}).press("Enter");
  await expect(id("coherence-views").locator("tr")).toHaveText(["A10","B01"]);
 }
 console.log("CONCEPTUAL_ONLY",JSON.stringify({route,status:await id("ordering-status").textContent(),noCPU:true}));
}
async function archive(route,want){
 const lesson=await page.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent));
 const selected=lesson.projectDrafts.explore??lesson.projectDrafts.example??Object.values(lesson.projectDrafts)[0];
 const pending=page.waitForEvent("download");await id("download").click();
 const d=await pending,path=root+"offline-"+route+".zip";await d.saveAs(path);
 const bytes=await readFile(path),parsed=await readProjectArchive(new Blob([bytes]),selected);
 expect(parsed.files["lesson.s"]).toBe(want);expect(parsed.files["lab.ld"]).toBe(await source(route,"lab.ld"));
 expect(parsed.buildOptions.hartCount).toBe(2);expect(parsed.buildOptions).toEqual(selected.buildOptions);
 console.log("EXACT_ARCHIVE",JSON.stringify({route,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex"),sourceSHA256:createHash("sha256").update(want).digest("hex"),options:parsed.buildOptions}));
}
try{
 await page.goto(base);
 const catalogue=await page.evaluate(async()=>await(await fetch("course/catalog.json")).json());
 expect(catalogue).toHaveLength(118);expect(catalogue.filter(x=>x.module==="chapter-10").map(x=>x.id)).toEqual(routes);
 console.log("PUBLISHED_X",JSON.stringify({commit,release,routes}));
 for(const [i,route] of routes.entries()){
  await open(route);
  if(i===4||i===5){await model(route);continue;}
  const expected=await source(route);
  await expect(id("source")).toHaveValue(expected); // exact known ordinary source before any execution
  if(i===6){await fence(9,"online");continue;}
  const positives=[[1,/read.*read.*store.*store/],[2,/SC.*status 0/],[2,/amoadd/],[2,/acquire.*release/]];
  if(i<4){await pair(route,positives[i][0],positives[i][1],"online",i===3);continue;}
  // Known safe authored lost-update starter, then ordinary atomic repair.
  expect(expected).not.toContain("amoadd.d.aqrl");await pair(route,1,/read.*read.*store.*store/);
  await page.locator('[data-chapter-draft="repair"]').filter({visible:true}).click();
  const scaffold=await source(route,"lesson-scaffold.s");await expect(id("source")).toHaveValue(scaffold);
  expect(scaffold).not.toContain("amoadd.d.aqrl");
  const repaired=scaffold.replace("        nop","        amoadd.d.aqrl t2,t6,(s1)");expect(repaired).not.toBe(scaffold);
  await page.locator(".cm-content").fill(repaired);await expect(id("source")).toHaveValue(repaired);
  await pair(route,2,/amoadd/,"repaired");
 }
 // One installed exact release with all eight offline routes. Fresh ordinary
 // edited atomic addition and static FENCE.I source replay are actual CPU tests.
 await page.goto(base);await id("app-status-open").click();await id("download-update").click();
 await expect(id("version-status")).toContainText("Downloaded and ready",{timeout:180000});
 console.log("OFFLINE_READY",await id("version-status").innerText());await context.setOffline(true);
 for(const [i,route] of routes.entries()){
  await open(route);expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  if(i===4||i===5){await expect(id("ordering-model")).toBeVisible();await expect(page.locator("#run,#debug,#step")).toHaveCount(0);}
  else if(i===7){await expect(id("source")).toHaveValue(/\.option norvc/);await expect(id("run")).toBeEnabled();}
  else await expect(id("source")).toHaveValue(await source(route));
  console.log("OFFLINE_ROUTE",route);
  if(i===2){
   const edited=(await source(route)).replace(".equ COUNT,1",".equ COUNT,3").replace("counter: .dword 0","counter: .dword 7");
   await page.locator(".cm-content").fill(edited);await expect(id("source")).toHaveValue(edited);
   await pair(route,13,/amoadd/,"offline-fresh");await archive(route,edited);
  }
  if(i===6){
   const edited=(await source(route)).replace("addi a0,x0,9","addi a0,x0,5");
   await page.locator(".cm-content").fill(edited);await expect(id("source")).toHaveValue(edited);
   await fence(5,"offline-fresh");
  }
 }
 await page.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
 await expect(page).toHaveURL(/\/lessons\/addition-wraps\/$/);
 expect(errors).toEqual([]);console.log("PUBLIC_X_BROWSER_PASS");
}finally{await context.setOffline(false).catch(()=>{});await context.close();await browser.close();}
