// Copyright © 2026 Christopher Snow
// Current ordinary shared assessment learner journeys. No historical defective
// program or arbitrary memory access is executed.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
import {ownStatsSource,ownStatsLibrary} from "../tests/fixtures/chapter14-own-array.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4714",out=process.env.ARTIFACTS??".build/xiv-ordinary";
const source=(folder,file="lesson.s")=>readFile(new URL("../content/chapter-14/"+folder+"/"+file,import.meta.url),"utf8");
const cfg=JSON.parse(await readFile(new URL("../content/chapter-14/array-statistics.json",import.meta.url),"utf8"));
const ld=await readFile(new URL("../site/course/user.ld",import.meta.url),"utf8"),library=ownStatsLibrary(cfg.blankTaskContract.dataSpecification.source);
const hash=s=>createHash("sha256").update(s).digest("hex");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
await mkdir(out,{recursive:true});
const id=(p,n)=>p.locator("#"+n),button=(p,k)=>p.locator('button[data-chapter-draft="'+k+'"]').filter({visible:true}).first(),wait=(p,s)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,s,{timeout:60000});
async function open(route,w,theme){
 const cx=await browser.newContext({viewport:{width:w,height:w===360?800:w===1440?1000:900},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await cx.newPage();
 p.on("pageerror",e=>{errors.push(e.message);console.log("PAGEERROR",route,e.stack)});
 await p.goto(base+"/lessons/"+route+"/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);
 await id(p,"run").evaluate(el=>el.scrollIntoView({block:"center"}));await geometry(p,route+"-initial-"+w+"-"+theme,false);
 return [p,cx];
}
async function geometry(p,tag,result){
 const g=await p.evaluate(result=>{const r=e=>e.getBoundingClientRect().toJSON(),run=r(document.querySelector("#run"));return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,run,editor:r(document.querySelector("#source-editor")),rows:result?[...document.querySelectorAll('[data-live-step="destination"]')].flatMap(e=>{const a=document.createRange();a.selectNodeContents(e);return [...a.getClientRects()].map(r=>r.toJSON())}):[]}},result);
 assert.equal(g.overflow,0);assert.ok(g.run.top>=0&&g.run.bottom<=g.h,JSON.stringify(g));if(result)for(const r of g.rows)assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,JSON.stringify(g));
 console.log("GEOMETRY",tag,JSON.stringify(g));await p.screenshot({path:out+"/"+tag+".png"});
}
const choose=async(p,k)=>{const b=p.locator('button[data-chapter-draft="'+k+'"]').first();await b.evaluate(el=>{const d=el.closest("details");if(d)d.open=true});await b.click()};
const select=async(p,name)=>id(p,"project-file-picker").selectOption(name);
const fill=async(p,text)=>p.locator(".cm-content").fill(text);
const finish=async p=>{await id(p,"continue").click();await wait(p,"Finished");};
const run=async (p,tag,values)=>{
 await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(v=>{const d=document.querySelector('[data-live-step="destination"]');return d?.textContent?.includes(v)},values.join(" · "),{timeout:60000});
 assert.equal(await id(p,"stats-detail").isVisible(),true);console.log("ACTUAL",tag,await id(p,"stats-registers").textContent(),await id(p,"stats-output").textContent(),await id(p,"stats-guards").textContent(),await id(p,"stats-artifact").textContent());await geometry(p,tag,true);
};
async function tools(p,tab){if(await id(p,"workspace-tools-dock").isHidden())await id(p,"workspace-tools-toggle").click();await id(p,"tab-"+tab).click();}
async function archive(p,selected,expected){
 if(await id(p,"download").isHidden())await tools(p,"registers");
 const wait=p.waitForEvent("download");await id(p,"download").click();const path=await(await wait).path();
 const actual=await readProjectArchive(new Blob([await readFile(path)]),{entry:selected,files:Object.entries(expected).map(([name,source])=>({name,source})),buildOptions:cfg.assessmentProject.buildOptions});
 assert.deepEqual({...actual.files},expected);assert.deepEqual(actual.buildOptions,cfg.assessmentProject.buildOptions);console.log("ARCHIVE",selected,Object.keys(actual.files).join(","));
}
async function caller(w,theme){
 const [p,c]=await open("separate-caller",w,theme);
 await select(p,"stats.s");assert.equal(await id(p,"source").inputValue(),"");assert.equal(await button(p,"reference").isDisabled(),true);await fill(p,library);
 await run(p,"caller-"+w+"-"+theme,["-5","7","5"]);assert.match(await id(p,"stats-registers").textContent(),/Actual a0: 0/);
 assert.match(await id(p,"stats-guards").textContent(),/left 0x1122334455667788.*right 0x7766554433221100/);
 if(w===360&&theme==="light"){
  await archive(p,"start.s",{"start.s":await source("separate-caller-scaffold","start.s"),"caller.c":await source("separate-caller-scaffold","caller.c"),"stats.s":library,"user.ld":ld});
  assert.equal(await button(p,"reference").isDisabled(),false);
  await finish(p);await choose(p,"reference");await select(p,"stats.s");assert.equal(await id(p,"source").inputValue(),await source("separate-caller","stats.s"));
  await choose(p,"explore");await select(p,"stats.s");assert.equal(await id(p,"source").inputValue(),library);
  await choose(p,"empty-practice");await select(p,"stats.s");assert.equal(await id(p,"source").inputValue(),"");await fill(p,library);await run(p,"caller-empty",["0","0","0"]);await finish(p);
  await choose(p,"abi-starter-practice");await select(p,"stats.s");await fill(p,library);await run(p,"caller-abi",["-5","7","5"]);const actual=await id(p,"stats-registers").textContent();assert.match(actual,/s0: 16.*s11: 27/);await finish(p);
  await choose(p,"unresolved-diagnostic");if(await id(p,"project-link").isHidden())await id(p,"workspace-tools-toggle").click();await id(p,"project-link").click();await wait(p,"Error");assert.match(await id(p,"diagnostics-summary").textContent()+await id(p,"diagnostic-lines").textContent(),/undefined|unresolved|stats/i);assert.equal(await id(p,"stats-detail").isHidden(),true);
 }else await finish(p);await c.close();
}
async function repair(w,theme){
 const [p,c]=await open("debug-statistics",w,theme);
 const blank=await source("debug-statistics-scaffold"),done=await source("debug-statistics-repaired-starter");
 assert.equal(await id(p,"source").inputValue(),blank);assert.equal(await button(p,"reference").isDisabled(),true);
 if(w===360&&theme==="light"){
  await id(p,"run").click();await wait(p,"Error");assert.match(await id(p,"diagnostics-summary").textContent()+await id(p,"diagnostic-lines").textContent(),/TODO|allocate aligned frame/i);assert.equal(await id(p,"stats-detail").isHidden(),true);
 }
 await fill(p,done);await run(p,"repair-"+w+"-"+theme,["-5","7","5"]);await finish(p);
 if(w===360&&theme==="light"){
  assert.equal(await button(p,"reference").isDisabled(),false);await choose(p,"reference");assert.equal(await id(p,"source").inputValue(),done);await choose(p,"explore");assert.equal(await id(p,"source").inputValue(),done);
  await fill(p,await source("debug-statistics-repaired-empty"));await run(p,"repair-zero",["0","0","0"]);await finish(p);
  await fill(p,await source("debug-statistics-repaired-wrap"));await run(p,"repair-wrap",["1","9223372036854775807","-9223372036854775808"]);await finish(p);
 }
 await c.close();
}
async function worksheet(route,w,theme){
 const [p,c]=await open(route,w,theme);assert.equal(await button(p,"reference").isDisabled(),true);assert.equal(await id(p,"assessment-answers").isHidden(),true);
 await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector('[data-live-step="destination"]').textContent.includes("Actual t2 = 10"));await geometry(p,route+"-"+w+"-"+theme,true);await finish(p);
 if(w===360&&theme==="light"){
  await choose(p,"reference");assert.equal(await id(p,"assessment-answers").isVisible(),true);await choose(p,"explore");assert.equal(await id(p,"assessment-answers").isHidden(),true);
  if(await id(p,"project-link").isHidden())await id(p,"workspace-tools-toggle").click();await id(p,"project-link").click();await wait(p,"Linked");
  await tools(p,"debugger");await id(p,"debug-disassembly").locator("summary").click();
  const rows=await p.locator("#debug-instructions button[data-address]").evaluateAll(rs=>rs.map(r=>({address:r.dataset.address,text:r.querySelector("code").textContent})));
  const load=rows.find(r=>/ld\s+t3,0\(t0\)/.test(r.text));assert.ok(load);
  await p.locator('#debug-instructions button[data-address="'+load.address+'"]').click();
  await id(p,"debug").click();await wait(p,"Paused");
  for(let i=1;i<=15;i++){
   await id(p,"step").click();await p.waitForFunction(n=>document.querySelector("#loop-trace-count").textContent.startsWith(n+" captured"),i,{timeout:60000});
  }
  assert.match(await id(p,"loop-trace-count").textContent(),/^15 captured/);assert.match(await id(p,"loop-trace-rows").textContent(),/Linked LD effective address \(from actual t0\).*Actual loaded t3/);console.log("TRACE",route,await id(p,"loop-trace-rows").textContent());await p.screenshot({path:out+"/"+route+"-trace.png"});
  await finish(p);const next=route==="decode-trace"?"negative":"four";
  await choose(p,next);await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(expected=>document.querySelector('[data-live-step="destination"]').textContent.includes("Actual t2 = "+expected),route==="decode-trace"?"-12":"4");await geometry(p,route+"-fresh",true);await finish(p);
 }
 await c.close();
}
try{
 for(const [w,theme] of (process.argv.includes("--caller-only")?[[1440,"dark"]]:[[360,"light"],[360,"dark"],[768,"light"],[768,"dark"],[1024,"light"],[1024,"dark"],[1440,"light"],[1440,"dark"]])){
  await caller(w,theme);if(!process.argv.includes("--caller-only")){await repair(w,theme);await worksheet("decode-trace",w,theme);await worksheet("performance-explanation",w,theme);}
 }
 if(!process.argv.includes("--caller-only")){
  const cx=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:"dark"}]}]}}),p=await cx.newPage();
  p.on("pageerror",e=>errors.push(e.message));await p.goto(base+"/");await id(p,"app-status-open").click();await id(p,"download-update").click();await p.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});
  await cx.setOffline(true);await p.goto(base+"/lessons/separate-caller/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);await select(p,"stats.s");await fill(p,library);await run(p,"caller-offline",["-5","7","5"]);await finish(p);
  await p.goto(base+"/lessons/performance-explanation/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector('[data-live-step="destination"]').textContent.includes("Actual t2 = 10"));await geometry(p,"performance-offline",true);await finish(p);await cx.close();
 }
 assert.deepEqual(errors,[]);console.log("CHAPTER14_ORDINARY_INTEGRATED_PASS");
}finally{await browser.close();}
