// Copyright © 2026 Christopher Snow
// Scope of #114 review 7402690662: learner copy, archive identity and guide links.
// No host script, firmware, board or CPU execution.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {loadChapter13HostContent} from "./chapter13-host-content.js";
import {hostProjectLesson} from "./chapter13-host-markup.js";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4385",out=process.env.ARTIFACTS;
if(out)await mkdir(out,{recursive:true});
const chapter=await loadChapter13HostContent(),sum=chapter.units[1],drafts=hostProjectLesson(sum).projectDrafts,
 label="Unmodified selected example — expected USB serial (not physically observed); for your edited source, calculate your own expected result.";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[],workers=[];
const id=(p,k)=>p.locator("#"+k),snap=p=>p.evaluate(()=>window.riscvWorkbench.snapshot().project),fields=p=>Object.fromEntries(p.files.map(f=>[f.name,f.source]));
async function context(w,h,theme){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:theme",value:theme},{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.stack));p.on("worker",w=>workers.push(w.url()));return [p,c];
}
async function route(p,id="rv32-sum"){
 await p.goto(base+"/lessons/"+id+"/");await p.waitForFunction(()=>Boolean(window.riscvWorkbench));
 assert.equal(await p.locator("#run,#debug,#step,#continue,#project-assemble,#project-link").count(),0);
}
async function task(p,expected){
 const brief=p.locator(".host-brief"),visible=brief.locator("span[data-host-activity]:not([hidden])");
 assert.equal(await visible.count(),1);assert.equal(await visible.textContent(),expected);
 assert.ok(await brief.textContent().then(t=>t.includes("Host build only; no browser Run.")));
}
async function geometry(p,tag){
 const g=await p.evaluate(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right};};
 return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,task:r(".host-brief"),editor:r("#source-editor"),primary:r("#download"),secondary:r("#host-instructions-toggle")};});
 assert.equal(g.overflow,0);assert.equal(g.scroll,0);assert.ok(g.task.bottom<=g.editor.top);
 for(const r of [g.task,g.editor,g.primary,g.secondary])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));
 assert.ok(g.primary.top-g.editor.bottom>=0&&g.primary.top-g.editor.bottom<=12);
 console.log("TASK FIRST GEOMETRY",tag,JSON.stringify(g));
 if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
async function archive(p,selected){
 const pending=p.waitForEvent("download");await id(p,"download").click();const d=await pending,bytes=await readFile(await d.path());
 assert.equal(d.suggestedFilename(),selected.hostProfile.id+"-source.zip");
 const source={...(await readProjectArchive(new Blob([bytes]),selected)).files};assert.deepEqual(source,fields(await snap(p)));return bytes;
}
async function edit(p,s){await p.locator(".cm-content").fill(s);assert.equal(await id(p,"source").inputValue(),s);}
async function importCurrent(p,bytes){
 await id(p,"project-import-status").evaluate(el=>el.textContent="");
 await id(p,"project-import-input").setInputFiles({name:"current.zip",mimeType:"application/zip",buffer:bytes});
 await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));
}
async function serial(p,key,value,tag){
 const details=id(p,"host-build-instructions");if(await details.getAttribute("open")===null)await id(p,"host-instructions-toggle").click();
 const block=p.locator('section[data-host-activity="'+key+'"]');
 assert.equal(await block.isVisible(),true);
 const paragraph=block.locator("p").filter({hasText:label});assert.equal(await paragraph.count(),1);
 assert.equal((await paragraph.locator("code").textContent()).trim(),value);
 assert.match(await block.textContent(),/riscv32-pico-elf-readelf.*build-fresh\/lab\.elf/s);
 console.log("SERIAL EXAMPLE ONLY",tag,JSON.stringify(await paragraph.textContent()));
 if(out){await paragraph.scrollIntoViewIfNeeded();await p.screenshot({path:out+"/"+tag+".png"});}
}
try{
 if(process.env.HOST_CORRECTION_GUIDE_ONLY!=="1"){
 // Every narrow route in both themes; 13.2 additionally at all wider profiles.
 for(const theme of ["light","dark"]){
  const [p,c]=await context(360,800,theme);
  for(const u of chapter.units){await route(p,u.id);await task(p,u.firstTask);await geometry(p,u.unit+"-360-"+theme);}
  await c.close();
 }
 for(const [w,h] of [[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const [p,c]=await context(w,h,theme);await route(p);await task(p,sum.firstTask);await geometry(p,"13.2-"+w+"-"+theme);await c.close();
 }
 const [p,c]=await context(360,800,"dark");await route(p);
 const starter=drafts.explore,original=starter.files[0].source,edited=original.replace("{-3,7,2}","{5,-2,9}");
 await edit(p,edited);await p.locator(".cm-content").press("Control+Home");await p.evaluate(()=>scrollTo(0,0));await p.waitForFunction(()=>scrollY===0);
 await task(p,sum.firstTask);await geometry(p,"sum-edited-source");const editedArchive=await archive(p,starter);
 await serial(p,"explore","sum=0x00000006","sum-edited-example");
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),original);await archive(p,starter);
 await serial(p,"explore","sum=0x00000006","sum-restored-example");
 await importCurrent(p,editedArchive);assert.equal(await id(p,"source").inputValue(),edited);await archive(p,starter);await serial(p,"explore","sum=0x00000006","sum-imported-example");
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),original);
 await id(p,"host-project-activity").selectOption("decimal-hundred");await task(p,sum.decimalFollowUp.firstTask);
 const d=drafts["decimal-hundred"],dOriginal=d.files[0].source,dEdited=dOriginal.replace("{100}","{9}");assert.notEqual(dOriginal,dEdited);
 await edit(p,dEdited);await p.locator(".cm-content").press("Control+Home");await p.evaluate(()=>scrollTo(0,0));await p.waitForFunction(()=>scrollY===0);
 await geometry(p,"decimal-edited-source");const dArchive=await archive(p,d);await serial(p,"decimal-hundred","sum=100","decimal-edited-example");
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),dOriginal);await archive(p,d);await serial(p,"decimal-hundred","sum=100","decimal-restored-example");
 await importCurrent(p,dArchive);assert.equal(await id(p,"source").inputValue(),dEdited);await archive(p,d);await serial(p,"decimal-hundred","sum=100","decimal-imported-example");
 await id(p,"host-project-activity").selectOption("explore");await task(p,sum.firstTask);assert.equal(await id(p,"source").inputValue(),original);await archive(p,starter);await serial(p,"explore","sum=0x00000006","sum-variant-switch-example");
 assert.match(await p.locator("main").textContent(),/replace the sum32 call arguments with 0,0/);
 assert.match(await p.locator('[data-host-checker="sum"]').textContent(),/checks lab.S, not changes to main.c/);
 await c.close();
 }
 const [g,gc]=await context(360,800,"light");
 for(const unit of ["board-led","button-polling","button-irq","combined-events"]){
  await route(g,unit);
  const anchor=unit==="board-led"?"setup":"button",link=g.locator('a[href="../../pico2/#'+anchor+'"]');
  assert.equal(await link.count(),1);
  if(unit==="board-led"){await id(g,"host-instructions-toggle").click();assert.match(await g.locator('section[data-host-activity="explore"]').textContent(),/riscv32-pico-elf-readelf.*build-fresh\/pico2_led\.elf/s);}
  await link.click();assert.ok(g.url().endsWith("/pico2/#"+anchor));
  assert.equal(await g.locator("h1").textContent(),"Optional Pico 2 board setup");
  assert.equal(await g.locator("#pico-build,#pico-source").count(),0);
  assert.match(await id(g,"build").textContent(),/pico2_led\.elf and pico2_led\.uf2.*lab\.elf and lab\.uf2/s);
  assert.match(await id(g,"button").textContent(),/disconnect the USB cable.*physical pin 20.*GND physical pin 18/s);
  await g.waitForFunction(()=>document.readyState==="complete"&&[...document.querySelectorAll(".pico-figure img")].every(i=>i.complete&&i.naturalWidth>0));
  await g.evaluate(()=>document.fonts.ready);
  await g.waitForFunction(()=>document.documentElement.scrollWidth===innerWidth,{},{timeout:5000});
  assert.equal(await g.evaluate(()=>innerWidth),360);assert.equal(await g.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  console.log("CANONICAL SETUP LINK",unit,anchor);
  if(out&&["board-led","button-polling"].includes(unit))await g.screenshot({path:out+"/guide-"+anchor+"-360.png"});
 }
 for(const anchor of ["flash","serial"]){await id(g,anchor).scrollIntoViewIfNeeded();if(out)await g.screenshot({path:out+"/guide-"+anchor+"-360.png"});}
 assert.deepEqual(workers,[]);assert.deepEqual(errors,[]);
 await g.getByRole("link",{name:"Historical trip-computer technical archive (optional)"}).click();
 assert.ok(g.url().endsWith("/pico2/trip-archive.html"));assert.equal(await id(g,"pico-source").count(),1);assert.equal(await id(g,"pico-build").count(),1);
 console.log("HISTORICAL ARCHIVE ACCESSIBLE; NOT EXECUTED");await gc.close();
 assert.deepEqual(errors,[]);console.log(process.env.HOST_CORRECTION_GUIDE_ONLY==="1"?"CANONICAL BOARD GUIDE CORRECTION PASS":"CHAPTER XIII INSTRUCTIONAL CORRECTION PASS");
}finally{await browser.close();}
