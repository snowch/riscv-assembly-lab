import {chromium,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const root=new URL(".",import.meta.url).pathname,base="https://snowch.github.io/riscv-assembly-lab/";
const commit="fef3d9172e1a57e43826a1d440077c0b72b1dddc",release="aafec7dd30506ac608f3a8392e858c285ab5f1ec3c2740ccc51c191c81618b4d";
const browser=await chromium.launch({headless:true,executablePath:"/usr/bin/chromium",args:["--disable-dev-shm-usage"]});
const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,storageState:{cookies:[],origins:[{origin:new URL(base).origin,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}});
const page=await context.newPage();page.setDefaultTimeout(20000);
const errors=[];page.on("pageerror",e=>errors.push(e.message));
const id=n=>page.locator("#"+n),live=k=>page.locator('[data-live-step="'+k+'"]');
const routes=["compressed-mixed-width","zbb-bit-operations","vector-length","vector-load-add-store","vector-mask-strip-mining","scalar-vector-add"];
async function open(route){await page.goto(base+"lessons/"+route+"/");await expect(page.getByRole("navigation",{name:"Breadcrumb"})).toContainText("Chapter 9 — ISA extensions");}
async function steps(values,mode){
 await expect(id("debug")).toBeEnabled();await id("debug").click();
 await expect(live("current")).toContainText("2 bytes",{timeout:60000});
 const entry=(await live("current").innerText()).match(/PC (0x[0-9a-f]+)/)[1];
 let offset=0;const observations=[];
 for(let i=0;i<3;i++){
  const before=await live("current").innerText();
  await id("step").click();await expect(live("destination")).toContainText("Actual t0 = "+values[i],{timeout:60000});
  offset+=[2,4,2][i];await expect(live("current")).toContainText("PC 0x"+(BigInt(entry)+BigInt(offset)).toString(16)+" ");
  observations.push({before,next:await live("current").innerText(),last:await live("last").innerText(),actual:await live("destination").innerText()});
 }
 await page.screenshot({path:root+"/published-91-"+mode+".png"});
 await id("continue").click();await expect(id("state-badge")).toHaveText("Finished",{timeout:60000});
 console.log("ACTUAL_C",JSON.stringify({mode,entry,observations,finished:true}));
}
async function download(label){
 const value=await id("external-source").inputValue();
 const pending=page.waitForEvent("download");await id("external-download").click();const d=await pending;
 const path=root+"/"+label+".s";await d.saveAs(path);
 const actual=await readFile(path);expect(actual.toString()).toBe(value);
 console.log("DOWNLOAD",JSON.stringify({label,bytes:actual.length,sha256:createHash("sha256").update(actual).digest("hex"),currentExact:true}));
}
try{
 await page.goto(base);
 const manifest=await page.evaluate(async()=>await(await fetch("release.json",{cache:"no-store"})).json());
 expect(manifest.commit).toBe(commit);expect(manifest.id).toBe(release);expect(manifest.files).toHaveLength(441);
 const catalogue=await page.evaluate(async()=>await(await fetch("course/catalog.json")).json());
 expect(catalogue).toHaveLength(110);expect(catalogue.filter(x=>x.module==="chapter-9").map(x=>x.id)).toEqual(routes);
 console.log("PUBLISHED",JSON.stringify({commit:manifest.commit,release:manifest.id,ix:routes}));
 await open(routes[0]);await steps([7,12,10],"online");
 for(let i=1;i<routes.length;i++){
  await open(routes[i]);
  await expect(page.locator(".external-target")).toContainText("There is no browser Run");
  await expect(page.locator("#run,#debug,#step")).toHaveCount(0);
  await expect(id("code-runner-open")).toBeHidden();expect(page.workers()).toHaveLength(0);
  const source=await id("external-source").inputValue();expect(source).toContain("li a7,93");
  if(i===2){
   const practice=page.getByRole("region",{name:"Edit and compare"});
   await expect(practice).toContainText("ta means tail agnostic and ma means mask agnostic");
   const table=practice.getByRole("region",{name:"Expected fresh readings"});
   const rows=await table.locator("tbody tr").evaluateAll(rs=>rs.map(r=>[...r.cells].map(c=>c.textContent)));
   expect(rows).toEqual([["128","m1","0","1","3","4","0xd0"],["128","m2","0","1","3","8","0xd1"],["256","m1","0","1","3","8","0xd0"],["256","m2","0","1","3","16","0xd1"]]);
   await page.locator(".cm-content").fill(source.replace("li t0,11","li t0,3"));
   await id("model-vlen").selectOption("256");await id("model-lmul").selectOption("2");await id("model-avl").selectOption("16");
   await expect(id("model-range")).toContainText("permitted vl = 16");await expect(page.locator(".external-csr-record").first()).toContainText("AVL 11");
   console.log("VISIBLE_93",JSON.stringify({rows,policy:await practice.locator("p").first().innerText(),model:await id("model-range").innerText(),historicalSeparate:true}));
   await practice.scrollIntoViewIfNeeded();await page.screenshot({path:root+"/published-93-fresh.png"});
  }
  if(i===4){
   await id("external-draft").selectOption("preservation");
   await expect(id("external-source")).toHaveValue(/out: \.word -99,-99,-99,-99,-99,-99,-99,-99/);
   await expect(id("external-debug-command")).toContainText("x/8dw &out");
   await expect(page.locator("[data-external-recording=preservation]")).toContainText("10, 10, 7, 7, -99, -99, -99, -99");
  }
  if(i===5){
   await expect(id("external-task")).toContainText("intentionally safe in-bounds subtraction mismatch");
   const procedure=id("external-array-procedure");
   await expect(procedure).toContainText("a[i]=i and b[i]=-2*i for i=0..16");await expect(procedure).toContainText("x/17dw &vector_out");
   await expect(procedure).toContainText("-2147483648 (raw 0x80000000) and 0");
   console.log("VISIBLE_96",JSON.stringify({task:await id("external-task").innerText(),procedure:await procedure.innerText()}));
   const repaired=source.replace("vsub.vv","vadd.vv").replace("a: .word 1,2,","a: .word 2147483647,-1,").replace("b: .word 11,10,","b: .word 1,1,").replaceAll("li a3,11","li a3,2");
   await page.locator(".cm-content").fill(repaired);await expect(id("external-source")).toHaveValue(repaired);
   await expect(id("external-draft").locator("option[value=reference]")).not.toHaveAttribute("disabled","");
   await expect(id("external-debug-command")).toContainText("x/11dw &scalar_out");
   await procedure.scrollIntoViewIfNeeded();await page.screenshot({path:root+"/published-96-procedure.png"});
  }
  await download("online-9."+(i+1));
 }
 await page.goto(base);await id("app-status-open").click();await id("download-update").click();
 await expect(id("version-status")).toContainText("Downloaded and ready",{timeout:180000});
 console.log("OFFLINE_READY",await id("version-status").innerText());await context.setOffline(true);
 await open(routes[0]);expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
 const original=await id("source").inputValue();
 await page.locator(".cm-content").fill(original.replace("c.li t0,7","c.li t0,3").replace("addi t0,t0,5","addi t0,t0,4").replace("c.addi t0,-2","c.addi t0,-1"));
 await steps([3,7,6],"offline");
 await open(routes[2]);expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
 const offline=await id("external-source").inputValue();expect(offline).toContain("li t0,3");
 await page.locator(".cm-content").fill(offline.replace("li t0,3","li t0,1"));
 await expect(page.locator(".external-record")).toContainText("Previously executed, not live");await download("offline-9.3");expect(page.workers()).toHaveLength(0);
 await open(routes[5]);expect(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
 const persisted=await id("external-source").inputValue();expect(persisted).toContain("li a3,2");expect(persisted).toContain("vadd.vv");await download("offline-9.6");expect(page.workers()).toHaveLength(0);
 console.log("OFFLINE",JSON.stringify({release,coreFresh:true,externalDraftsPersisted:true,exactDownloads:true}));
 expect(errors).toEqual([]);console.log("BROWSER_SMOKE_PASS");
}finally{await context.setOffline(false).catch(()=>{});await context.close();await browser.close();}
