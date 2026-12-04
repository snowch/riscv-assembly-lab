// Copyright © 2026 Christopher Snow
// Current ordinary repaired scaffold archive, stale and offline.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {readProjectArchive} from "../site/course/project-workspace.js";
import {chromium} from "@playwright/test";
const base=process.env.BASE_URL??"http://127.0.0.1:4714",out=process.env.ARTIFACTS;
if(out)await mkdir(out,{recursive:true});
const c=JSON.parse(await readFile(new URL("../content/chapter-14/debug-statistics.json",import.meta.url),"utf8"));
const ld=await readFile(new URL("../site/course/user.ld",import.meta.url),"utf8"),src=key=>readFile(new URL("../content/chapter-14/"+c.projects[key].folder+"/lesson.s",import.meta.url),"utf8");
const starter=await src("repaired-starter"),zero=await src("repaired-empty");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
const id=(p,n)=>p.locator("#"+n),wait=(p,s)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,s,{timeout:60000});
async function run(p,values){await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(v=>document.querySelector('[data-live-step="destination"]').textContent.includes(v),values.join(" · "));}
async function finish(p){await id(p,"continue").click();await wait(p,"Finished");}
async function shot(p,n){if(out)await p.screenshot({path:out+"/"+n+".png"})}
const cx=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:"dark"}]}]}}),p=await cx.newPage();p.on("pageerror",e=>errors.push(e.message));
try{
 await p.goto(base+"/");await id(p,"app-status-open").click();await id(p,"download-update").click();await p.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});
 await p.goto(base+"/lessons/debug-statistics/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);
 await p.locator(".cm-content").fill(starter);await run(p,["-5","7","5"]);const identity=await id(p,"stats-artifact").textContent();
 if(await id(p,"download").isHidden())await id(p,"workspace-tools-toggle").click();
 const pending=p.waitForEvent("download");await id(p,"download").click();const zipPath=await(await pending).path();
 const archived=await readProjectArchive(new Blob([await readFile(zipPath)]),{entry:"lesson.s",files:[{name:"lesson.s",source:starter},{name:"user.ld",source:ld}],buildOptions:c.assessmentProject.buildOptions});
 assert.deepEqual({...archived.files},{"lesson.s":starter,"user.ld":ld});assert.deepEqual(archived.buildOptions,c.assessmentProject.buildOptions);
 await p.locator(".cm-content").fill(zero);assert.equal(await id(p,"stats-detail").isHidden(),true);assert.equal(await id(p,"download-elf").isDisabled(),true);
 await id(p,"project-import-input").setInputFiles(zipPath);await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));
 assert.equal(await id(p,"source").inputValue(),starter);await run(p,["-5","7","5"]);assert.equal(await id(p,"stats-artifact").textContent(),identity);await shot(p,"archive-replay");await finish(p);
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),zero);
 await cx.setOffline(true);await p.reload();await p.waitForFunction(()=>!document.querySelector("#run").disabled);assert.equal(await id(p,"source").inputValue(),zero);
 await run(p,["0","0","0"]);assert.match(await id(p,"stats-output").textContent(),/\+0 0.*\+8 0.*\+16 0/);await shot(p,"offline-zero");await id(p,"stop").click();await wait(p,"Stopped");assert.equal(await id(p,"stats-detail").isHidden(),true);
 assert.deepEqual(errors,[]);console.log("REPAIR_ARCHIVE_STALE_UNDO_OFFLINE_PASS",identity);
}finally{await cx.close();await browser.close()}
