import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {chromium} from "@playwright/test";
const repo=process.env.APPROVED_REPO;
const {loadChapter13HostContent}=await import(repo+"/tools/chapter13-host-content.js");
const {hostProjectLesson}=await import(repo+"/tools/chapter13-host-markup.js");
const {readProjectArchive}=await import(repo+"/site/course/project-workspace.js");
const {readSourceZip}=await import(repo+"/site/course/zip.js");
const base="https://snowch.github.io/riscv-assembly-lab",root=new URL(".",import.meta.url).pathname;
const manifest=JSON.parse(execFileSync("curl",["-fsSL","--max-time","30",base+"/release.json"]));
assert.deepEqual([manifest.commit,manifest.id,manifest.files.length],["7e31b131030a5adac83f538cc2d2274d05323452","b11ff7e1fda1baf7dd4dbf221b7eead4dacd8ddddb76e7ce3f2017cecd8168a7",538]);
const chapter=await loadChapter13HostContent(),sum=chapter.units[1],drafts=hostProjectLesson(sum).projectDrafts,fields=p=>Object.fromEntries(p.files.map(f=>[f.name,f.source])),sha=x=>createHash("sha256").update(x).digest("hex");
const label="Unmodified selected example — expected USB serial (not physically observed); for your edited source, calculate your own expected result.";
const browser=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage"]});
const errors=[],workers=[],c=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:theme",value:process.env.OFFLINE?"dark":"light"},{name:"riscv-assembly-lab:runner-intro:1",value:"1"}]}]}}),p=await c.newPage(),id=k=>p.locator("#"+k),snap=()=>p.evaluate(()=>window.riscvWorkbench.snapshot().project),shot=tag=>p.screenshot({path:root+tag+".png"});
p.on("pageerror",e=>errors.push(e.stack));p.on("worker",w=>workers.push(w.url()));
async function ready(){
 await p.waitForFunction(()=>Boolean(window.riscvWorkbench));assert.equal(await p.locator("#run,#debug,#step,#continue,#project-assemble,#project-link").count(),0);
}
async function route(slug="rv32-sum"){await p.goto(base+"/lessons/"+slug+"/");await ready();}
async function task(expected){
 const brief=p.locator(".host-brief"),v=brief.locator("span[data-host-activity]:not([hidden])");assert.equal(await v.count(),1);assert.equal(await v.textContent(),expected);assert.ok((await brief.textContent()).includes("Host build only; no browser Run."));
}
async function geometry(tag){
 const g=await p.evaluate(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right};};return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,task:r(".host-brief"),editor:r("#source-editor"),primary:r("#download"),secondary:r("#host-instructions-toggle")};});
 assert.equal(g.overflow,0);assert.equal(g.scroll,0);assert.ok(g.task.bottom<=g.editor.top);for(const r of [g.task,g.editor,g.primary,g.secondary])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));assert.ok(g.primary.top-g.editor.bottom>=0&&g.primary.top-g.editor.bottom<=12);
 console.log("TASK_FIRST",tag,JSON.stringify(g));await shot(tag);
}
async function archive(spec,tag,want=fields(spec)){
 const pending=p.waitForEvent("download");await id("download").click();const d=await pending,bytes=await readFile(await d.path());
 assert.equal(d.suggestedFilename(),spec.hostProfile.id+"-source.zip");
 const parsed=await readProjectArchive(new Blob([bytes]),spec);assert.deepEqual({...parsed.files},want);assert.deepEqual({...parsed.files},fields(await snap()));
 await writeFile(root+tag+".zip",bytes);
 console.log("EXACT_CURRENT_ZIP",tag,sha(bytes),bytes.length,JSON.stringify(Object.entries(parsed.files).map(([name,source])=>({name,sha256:sha(source)}))));
}
async function edit(s){await p.locator(".cm-content").fill(s);assert.equal(await id("source").inputValue(),s);}
async function serial(key,value,tag){
 const details=id("host-build-instructions");if(await details.getAttribute("open")===null)await id("host-instructions-toggle").click();
 const block=p.locator('section[data-host-activity="'+key+'"]');assert.equal(await block.isVisible(),true);
 const paragraph=block.locator("p").filter({hasText:label});assert.equal(await paragraph.count(),1);assert.equal((await paragraph.locator("code").textContent()).trim(),value);assert.match(await block.textContent(),/These are not outputs of current edits/);assert.match(await block.textContent(),/riscv32-pico-elf-readelf.*build-fresh\/lab\.elf/s);
 console.log("UNMODIFIED_EXAMPLE_ONLY",tag,JSON.stringify(await paragraph.textContent()));await paragraph.scrollIntoViewIfNeeded();await shot(tag);
}
async function checker(type,spec){
 const pending=p.waitForEvent("download");await p.locator('[data-host-checker="'+type+'"] a[download]').click();const d=await pending,bytes=await readFile(await d.path());
 assert.equal(d.suggestedFilename(),type+"-checker.zip");const names=spec.files.map(f=>f.name);
 assert.deepEqual({...await readSourceZip(new Blob([bytes]),{hostManifest:names})},fields(spec));await writeFile(root+type+"-checker.zip",bytes);
 console.log("SEPARATE_EXACT_CHECKER",type,names.join(","),sha(bytes));
}
const starter=drafts.explore,original=starter.files[0].source,edited=original.replace("{-3,7,2}","{5,-2,9}");assert.notEqual(edited,original);
try{
 if(process.env.LABELS_ONLY){
 if(!process.env.VARIANTS_ONLY)for(const u of chapter.units){
  await route(u.id);assert.match(await p.locator(".host-physical").textContent(),/Not tested on a physical board/);
  await id("host-instructions-toggle").click();
  const block=p.locator('section[data-host-activity="explore"]');
  assert.equal(await block.isVisible(),true);
  assert.match(await block.textContent(),/Historical pinned build record only.*No current host or board result displayed/s);
  assert.match(await block.textContent(),/These are not outputs of current edits/);
  const expected=block.locator("p").filter({hasText:label});
  assert.equal(await expected.count(),u.project.expectedSerial?1:0);
  console.log("VISIBLE_EXPECTED_HISTORICAL_SCOPE",u.id,(await expected.count())?JSON.stringify(await expected.textContent()):"No fixed USB serial example declared",await p.locator(".host-physical").textContent());
 }
 await route();
 for(const v of sum.decimalFollowUp.variants){
  await id("host-project-activity").selectOption("decimal-"+v.key);
  await serial("decimal-"+v.key,v.expectedSerial.trim(),"variant-label-"+v.key);
 }
 console.log("APPROVED_SERIAL_VARIANTS_PASS");
 }else if(process.env.OFFLINE){
 await p.goto(base+"/");await id("app-status-open").click();
 for(let attempt=1;attempt<=4;attempt++){
  await id("download-update").click();await p.waitForFunction(()=>{const s=document.querySelector("#version-status")?.textContent??"";return s.includes("Downloaded and ready")||s.includes("Download paused");},null,{timeout:180000});
  const status=await id("version-status").innerText();console.log("OFFLINE_INSTALL",attempt,status);if(status.includes("Downloaded and ready"))break;if(attempt===4)throw Error("Offline installation remained paused");
 }
 await c.setOffline(true);await route();assert.equal(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)),true);
 await edit(edited);await archive(starter,"offline-edited",{...fields(starter),"main.c":edited});
 await serial("explore","sum=0x00000006","offline-edited-expected");
 await checker("sum",sum.checker);
 await p.reload();await ready();assert.equal(await id("source").inputValue(),edited);await archive(starter,"offline-reload",{...fields(starter),"main.c":edited});
 console.log("OFFLINE_CURRENT_RELOAD_AND_CHECKER_PASS");
 }else{
 await p.goto(base+"/");await p.locator("#course-contents > summary").click();await p.locator("#chapter-13 > summary").click();await p.locator('#chapter-13 a[href="./lessons/board-led/"]').click();
 for(const [i,unit] of chapter.units.entries()){
  await ready();assert.ok(p.url().endsWith("/lessons/"+unit.id+"/"));const spec=hostProjectLesson(unit).projectDrafts.explore;assert.deepEqual(await snap(),spec);
  await task(unit.firstTask);await geometry("published-"+unit.id);
  for(const f of spec.files){await id("project-file-picker").selectOption(f.name);assert.equal(await id("source").inputValue(),f.source);}
  await archive(spec,"current-"+unit.id);
  if(i+1<chapter.units.length)await p.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
 }
 await id("lesson-complete").check();await p.locator(".brand").click();assert.match(await id("course-progress").textContent(),/131 lessons · 0 marked complete in this browser. Optional Chapter XIII: 9 lessons · 1 marked complete./);console.log("OPTIONAL_PROGRESS_SEPARATE");
 await route();await edit(edited);await archive(starter,"edited-sum",{...fields(starter),"main.c":edited});await serial("explore","sum=0x00000006","sum-edited-expected");
 await id("restore").click();assert.equal(await id("source").inputValue(),original);await archive(starter,"restored-sum");await serial("explore","sum=0x00000006","sum-restored-expected");
 await checker("sum",sum.checker);
 await id("host-project-activity").selectOption("decimal-hundred");await task(sum.decimalFollowUp.firstTask);
 const d=drafts["decimal-hundred"],dOriginal=d.files[0].source,dEdited=dOriginal.replace("{100}","{9}");assert.notEqual(dOriginal,dEdited);
 await edit(dEdited);await archive(d,"edited-decimal",{...fields(d),"main.c":dEdited});await serial("decimal-hundred","sum=100","decimal-edited-expected");
 await id("restore").click();assert.equal(await id("source").inputValue(),dOriginal);await archive(d,"restored-decimal");await serial("decimal-hundred","sum=100","decimal-restored-expected");await checker("decimal",sum.decimalFollowUp.checker);
 await id("host-project-activity").selectOption("explore");await task(sum.firstTask);assert.equal(await id("source").inputValue(),original);await serial("explore","sum=0x00000006","sum-variant-switch-expected");
 assert.match(await p.locator("main").textContent(),/replace the sum32 call arguments with 0,0/);
 for(const unit of ["board-led","button-polling","button-irq","combined-events"]){
  await route(unit);const anchor=unit==="board-led"?"setup":"button",link=p.locator('a[href="../../pico2/#'+anchor+'"]');assert.equal(await link.count(),1);
  if(unit==="board-led"){await id("host-instructions-toggle").click();assert.match(await p.locator('section[data-host-activity="explore"]').textContent(),/riscv32-pico-elf-readelf.*build-fresh\/pico2_led\.elf/s);}
  await link.click();assert.ok(p.url().endsWith("/pico2/#"+anchor));assert.equal(await p.locator("h1").textContent(),"Optional Pico 2 board setup");assert.equal(await p.locator("#pico-build,#pico-source").count(),0);
  assert.match(await id("build").textContent(),/pico2_led\.elf and pico2_led\.uf2.*lab\.elf and lab\.uf2/s);assert.match(await id("button").textContent(),/disconnect the USB cable.*physical pin 20.*GND physical pin 18/s);
  await p.waitForFunction(()=>document.readyState==="complete"&&[...document.querySelectorAll(".pico-figure img")].every(i=>i.complete&&i.naturalWidth>0));await p.evaluate(()=>document.fonts.ready);await p.waitForFunction(()=>document.documentElement.scrollWidth===innerWidth);
  console.log("CANONICAL_OPTIONAL_GUIDE",unit,anchor);if(["board-led","button-polling"].includes(unit))await shot("guide-"+anchor);
 }
 // Historical archive is verified accessible separately via release integrity; no archive UI invoked.
 console.log("ONLINE_XIII_PASS");
 }
 assert.deepEqual(errors,[]);assert.deepEqual(workers,[]);console.log("NO_BROWSER_EXECUTION_WORKER");
}finally{await browser.close();}
