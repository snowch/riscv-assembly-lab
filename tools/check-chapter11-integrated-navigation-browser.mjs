// Copyright © 2026 Christopher Snow
// Canonical XI release smoke: offline actual normal user write plus model/navigation identity.
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
import {readFile,mkdir} from "node:fs/promises";
const base=process.env.BASE_URL??"http://127.0.0.1:4707",out=process.env.ARTIFACTS;
const chapter=["privilege-csr","elf-load-stack","ecall-write","exceptions-interrupts","timer-context-switch","sv39-page-walk","guard-page-fault","tlb-sfence","ascii-uppercase"];
const configs=Object.fromEntries(await Promise.all(chapter.map(async id=>[id,JSON.parse(await readFile(new URL("../content/chapter-11/"+id+".json",import.meta.url),"utf8"))])));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]});
const context=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:"dark"}]}]}});
const p=await context.newPage(),errors=[];
p.on("pageerror",e=>errors.push(e.message));
const id=n=>p.locator("#"+n);
try{
 const release=await (await p.request.get(base+"/release.json")).json();
 if(process.env.EXPECTED_COMMIT)assert.equal(release.commit,process.env.EXPECTED_COMMIT);
 const immutable=await (await p.request.get(base+"/releases/"+release.id+"/release.json")).json();assert.deepEqual(immutable,release);
 console.log("LOCAL_RELEASE",release.commit,release.id,release.files.length);
 await p.goto(base+"/");
 await id("app-status-open").click();await id("download-update").click();
 await p.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});
 await context.setOffline(true);
 await p.goto(base+"/lessons/shared-counter-repair/");
 for(const [i,route] of chapter.entries()){
  await p.locator(".lesson-navigation a").last().click();
  assert.ok(p.url().endsWith("/lessons/"+route+"/"),p.url());
  assert.ok(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)));
  const lesson=JSON.parse(await id("lesson-data").textContent()),config=configs[route];
  const entry=await p.evaluate(async id=>(await (await fetch("../../course/catalog.json")).json()).find(l=>l.id===id),route);
  assert.equal(entry.unit,"11."+(i+1));assert.equal(entry.module,"chapter-11");assert.equal(lesson.id,route);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  if(config.kind==="program"){
   const starter=await readFile(new URL("../content/chapter-11/"+config.sourceFile,import.meta.url),"utf8");
   assert.equal(await id("source").inputValue(),starter);assert.equal(lesson.starter,starter);
   await p.waitForFunction(()=>!document.querySelector("#run").disabled);
   if(route==="ecall-write"){
    await p.locator(".cm-content").fill(starter.replace('.ascii "Hi\\n"','.ascii "A\\n"').replace("li a2,3","li a2,2"));
    await id("run").click();await p.waitForFunction(()=>document.querySelector("#ecall-write-saved").textContent==="Actual saved result s0 2",null,{timeout:60000});
    assert.equal(await id("ecall-write-output").textContent(),"A\n");
    if(out){await mkdir(out,{recursive:true});await p.screenshot({path:out+"/exact-head-offline-write.png"});}
    await id("continue").click();await p.waitForFunction(()=>document.querySelector("#state-badge").textContent==="Finished");
    assert.equal(await id("chapter-live-step").isHidden(),true);
   }
  }else assert.equal(await p.locator("#run,#debug,#step").count(),0);
  console.log("OFFLINE_CANONICAL",entry.unit,route,config.kind);
 }
 const catalogue=await p.evaluate(async()=>(await (await fetch("../../course/catalog.json")).json()).map(x=>x.id));assert.equal(catalogue.length,124);
 for(const retired of ["system-calls","elf-entry","memory-protection"])assert.ok(!catalogue.includes(retired));
 assert.deepEqual(errors,[]);console.log("XI_INTEGRATED_OFFLINE_PASS");
}finally{await browser.close();}
