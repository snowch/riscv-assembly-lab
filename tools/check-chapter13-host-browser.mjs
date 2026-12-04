// Copyright © 2026 Christopher Snow
// Ordinary host-source editing and transfer only; no runner or host execution.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {loadChapter13HostContent} from "./chapter13-host-content.js";
import {hostProjectLesson} from "./chapter13-host-markup.js";
import {readProjectArchive} from "../site/course/project-workspace.js";
import {readSourceZip} from "../site/course/zip.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4381",out=process.env.ARTIFACTS;
if(out)await mkdir(out,{recursive:true});
const chapter=await loadChapter13HostContent(),lesson=hostProjectLesson(chapter.units[1]),starter=lesson.projectDrafts.explore;
const fields=p=>Object.fromEntries(p.files.map(f=>[f.name,f.source]));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[],workers=[];
const id=(p,k)=>p.locator("#"+k),api=p=>p.evaluate(()=>window.riscvWorkbench.snapshot().project);
async function context(w,h,theme) {
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,
  storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:theme",value:theme},{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.stack));p.on("worker",worker=>workers.push(worker.url()));return [p,c];
}
async function readyHost(p){await p.waitForFunction(()=>Boolean(window.riscvWorkbench));
 assert.equal(await p.locator("#run,#debug,#step,#continue,#project-assemble,#project-link").count(),0);}
async function route(p,slug="rv32-sum"){await p.goto(base+"/lessons/"+slug+"/");await readyHost(p);}
async function download(p,spec){
 const pending=p.waitForEvent("download");await id(p,"download").click();let d=await pending;
 assert.equal(d.suggestedFilename(),spec.hostProfile.id+"-source.zip");
 return {archive:new Blob([await readFile(await d.path())]),name:d.suggestedFilename()};
}
async function geometry(p,tag){
 const g=await p.evaluate(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right};};
 return {w:innerWidth,h:innerHeight,scroll:scrollY,overflow:document.documentElement.scrollWidth-innerWidth,editor:r("#source-editor"),primary:r("#download"),secondary:r("#host-instructions-toggle")};});
 console.log("HOST GEOMETRY",tag,JSON.stringify(g));assert.equal(g.overflow,0);assert.equal(g.scroll,0);
 for(const r of [g.editor,g.primary,g.secondary])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));
 assert.ok(g.primary.top-g.editor.bottom>=0&&g.primary.top-g.editor.bottom<=12);
 if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
async function edit(p,value){await p.locator(".cm-content").fill(value);assert.equal(await id(p,"source").inputValue(),value);}
async function importBlob(p,blob,good){
 await id(p,"project-import-input").setInputFiles({name:"project.zip",mimeType:"application/zip",buffer:Buffer.from(await blob.arrayBuffer())});
 await p.waitForFunction(good=>{const value=document.querySelector("#project-import-status").textContent;return good?value.includes("All project files imported"):value.includes("Expected")||value.includes("Choose a source ZIP")||value.includes("Invalid");},good);
}
async function checkerDownload(p,type,checker){
 const pending=p.waitForEvent("download");await p.locator('[data-host-checker="'+type+'"] a[download]').click();
 const d=await pending;
 assert.equal(d.suggestedFilename(),type+"-checker.zip");
 const names=checker.files.map(f=>f.name);
 assert.deepEqual({...await readSourceZip(new Blob([await readFile(await d.path())]),{hostManifest:names})},fields(checker));
 console.log("SEPARATE EXACT CHECKER",type,names.join(","));
}
try{
 if(process.env.HOST_SUPPLEMENT_ONLY==="1"){
  const theme=process.env.HOST_SUPPLEMENT_THEME??"dark";
  const [p,c]=await context(360,800,theme);
  for(const unit of chapter.units){
   await route(p,unit.id);await geometry(p,"unit-"+unit.unit+"-360-"+theme);
  }
  await route(p);await checkerDownload(p,"sum",chapter.units[1].checker);
  await id(p,"host-project-activity").selectOption("decimal-hundred");
  await p.evaluate(()=>scrollTo(0,0));await p.waitForFunction(()=>scrollY===0);await geometry(p,"decimal-current-360-"+theme);
  await checkerDownload(p,"decimal",chapter.units[1].decimalFollowUp.checker);
  await id(p,"host-instructions-toggle").click();
  const hist=p.locator('section[data-host-activity="decimal-hundred"]');
  assert.match(await hist.textContent(),/Recorded original ELF SHA-256/);
  assert.match(await hist.textContent(),/These are not outputs of current edits/);
  if(out)await p.screenshot({path:out+"/decimal-host-instructions-"+theme+".png"});
  assert.deepEqual(errors,[]);assert.deepEqual(workers,[]);console.log("SUPPLEMENTAL HOST GEOMETRY / CHECKER / HISTORICAL LABEL PASS");await c.close();
 }else{
 for(const [w,h] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const [p,c]=await context(w,h,theme);await route(p);assert.equal(await p.locator("html").getAttribute("data-theme"),theme);
  await geometry(p,"sum-"+w+"-"+theme);await id(p,"host-instructions-toggle").click();assert.equal(await id(p,"host-build-instructions").getAttribute("open"),"");
  assert.match(await p.locator('section[data-host-activity="explore"]').textContent(),/bash build.sh.*build-fresh/s);
  const d=await download(p,starter);assert.deepEqual({...((await readProjectArchive(d.archive,starter)).files)},fields(starter));await c.close();
 }
 const [p,c]=await context(360,800,"dark");
 await p.goto(base+"/");await p.locator("#course-contents > summary").click();await p.locator("#chapter-13 > summary").click();
 await p.locator('#chapter-13 a[href="./lessons/board-led/"]').click();
 for(const [i,unit] of chapter.units.entries()){
  await readyHost(p);assert.ok(p.url().endsWith("/lessons/"+unit.id+"/"));const s=hostProjectLesson(unit).projectDrafts.explore;
  assert.deepEqual(await api(p),s);
  for(const f of s.files){await id(p,"project-file-picker").selectOption(f.name);assert.equal(await id(p,"source").inputValue(),f.source);}
  const d=await download(p,s);assert.deepEqual({...((await readProjectArchive(d.archive,s)).files)},fields(s));
  console.log("CANONICAL NEXT / EXACT STARTER",unit.unit,s.files.length,s.hostProfile.id);
  if(i+1<chapter.units.length)await p.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
 }
 await id(p,"lesson-complete").check();await p.locator(".brand").click();
 assert.match(await id(p,"course-progress").textContent(),/131 lessons · 0 marked complete in this browser. Optional Chapter XIII: 9 lessons · 1 marked complete./);
 console.log("OPTIONAL COMPLETION DOES NOT COUNT TOWARD OTHER LESSONS");
 await route(p);await id(p,"project-file-picker").selectOption("main.c");
 const edited=starter.files[0].source.replace("{-3,7,2}","{5,-2,9}");
 await edit(p,edited);await p.locator(".cm-content").press("Control+Home");await p.evaluate(()=>scrollTo(0,0));
 if(out)await p.screenshot({path:out+"/edited-current-main.png"});
 await id(p,"project-file-picker").selectOption("lab.S");const asm=starter.files[1].source+"\n# ordinary comment\n";await edit(p,asm);
 const cMake=starter.files[2].source+"\n# ordinary comment\n";await id(p,"project-file-picker").selectOption("CMakeLists.txt");await edit(p,cMake);
 let actual=await api(p);const saved=await download(p,starter);assert.deepEqual({...((await readProjectArchive(saved.archive,starter)).files)},fields(actual));
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),starter.files[2].source);
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),cMake);
 await id(p,"host-project-activity").selectOption("decimal-hundred");const decimal=lesson.projectDrafts["decimal-hundred"];
 assert.deepEqual(await api(p),decimal);await id(p,"host-instructions-toggle").click();
 assert.equal(await p.locator('section[data-host-activity="decimal-hundred"]').isVisible(),true);
 assert.equal(await p.locator('[data-host-checker="decimal"]').isVisible(),true);
 assert.equal(await p.locator('[data-host-checker="sum"]').isVisible(),false);
 const dd=await download(p,decimal);assert.deepEqual({...((await readProjectArchive(dd.archive,decimal)).files)},fields(decimal));
 await id(p,"host-project-activity").selectOption("explore");assert.deepEqual(await api(p),actual);
 await id(p,"project-file-picker").selectOption("main.c");await edit(p,edited+"\n/* another ordinary edit */\n");
 const dirty=await api(p);
 await importBlob(p,dd.archive,false);assert.deepEqual(await api(p),dirty);
 await id(p,"project-import-status").evaluate(el=>el.textContent="");await importBlob(p,new Blob(["not a source ZIP"]),false);assert.deepEqual(await api(p),dirty);
 await id(p,"project-import-status").evaluate(el=>el.textContent="");await importBlob(p,saved.archive,true);assert.deepEqual(await api(p),actual);
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),dirty.files[0].source);
 await p.reload();await p.waitForFunction(()=>Boolean(window.riscvWorkbench));assert.equal(await id(p,"source").inputValue(),dirty.files[0].source);
 console.log("CURRENT EDIT / EXACT ZIP / PER-FILE RESTORE-UNDO / FOREIGN-MALFORMED REJECTION / VARIANT ISOLATION / RELOAD PASS");
 await c.close();
 const [o,oc]=await context(360,800,"dark");await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 await route(o);await edit(o,edited);await id(o,"host-instructions-toggle").click();
 assert.match(await o.locator('section[data-host-activity="explore"]').textContent(),/bash build.sh/);
 const offline=await download(o,starter);assert.equal((await readProjectArchive(offline.archive,starter)).files["main.c"],edited);
 await o.reload();await o.waitForFunction(()=>Boolean(window.riscvWorkbench));assert.equal(await id(o,"source").inputValue(),edited);
 console.log("OFFLINE ACTUAL DOWNLOAD / CURRENT EDIT / HOST INSTRUCTIONS / RELOAD PASS");await oc.close();
 assert.deepEqual(errors,[]);assert.deepEqual(workers,[]);console.log("HOST PROFILE BROWSER PASS (no runtime Worker)");
 }
}finally{await browser.close();}
