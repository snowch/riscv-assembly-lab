// Copyright © 2026 Christopher Snow
// Opt-in actual shared learner reference only; no Chapter X public activation.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4671",out=process.env.ARTIFACTS,correction=process.argv.includes("--review-correction");
const routes=["two-harts-shared-word","atomic-add"],copy={
 "two-harts-shared-word":{unit:"10.1",cue:"Each hart has its own registers and PC. Both read shared 0 before writing. Each adds 1: how many survive?"},
 "atomic-add":{unit:"10.3",cue:"AMOADD adds atomically, returning the old value, not the sum. Each hart adds 1 to shared 0: predict last old value and final RAM."}
},sources=Object.fromEntries(await Promise.all(routes.map(async id=>[id,await readFile(new URL("../content/chapter-10/"+id+"/lesson.s",import.meta.url),"utf8")])));
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:["--no-sandbox"]}),errors=[];
const id=(p,n)=>p.locator("#"+n),live=(p,k)=>p.locator('[data-live-step="'+k+'"]');
async function open(w=1440,h=1000,theme="light",route){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.message));if(route)await p.goto(base+"/lessons/"+route+"/");return [p,c];
}
const wait=(p,word)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,word,{timeout:60000});
async function run(p,n,tag,w,h){
 await id(p,"run").click();await wait(p,"Paused");
 await p.waitForFunction(s=>document.querySelector('[data-live-step="destination"]').textContent==="Shared counter "+s,String(n),{timeout:60000});
 assert.match(await live(p,"current").textContent(),/Selected H0 PC/);
 assert.match(await live(p,"inputs").textContent(),/Peer H1/);
 const data=await id(p,"pair-memory").textContent();assert.match(data,/done words \(32 bits each\): H0 1 · H1 1/);
 const geometry=await p.evaluate(()=>{
  const b=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});
  const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(b)});
  return {w:innerWidth,scroll:document.documentElement.scrollWidth,h:innerHeight,run:b(document.querySelector("#run").getBoundingClientRect()),select:b(document.querySelector("#pair-hart-select").getBoundingClientRect()),rows};
 });
 if(w){
  assert.equal(geometry.w,w);assert.equal(geometry.scroll,w);
  for(const r of [geometry.run,geometry.select,...geometry.rows])assert.ok(r.top>=0&&r.bottom<=h&&r.left>=0&&r.right<=w,tag+" "+JSON.stringify(geometry));
 }
 console.log("PAIR_RESULT",tag,data,await live(p,"last").textContent(),JSON.stringify(geometry));
 if(out&&w)await p.screenshot({path:out+"/"+tag+".png"});
}
async function finish(p){await id(p,"continue").click();await wait(p,"Finished");assert.equal(await id(p,"chapter-live-step").isHidden(),true);assert.equal(await id(p,"pair-details").isHidden(),true);}
async function edit(p,source){await p.locator(".cm-content").fill(source);assert.equal(await id(p,"chapter-live-step").isHidden(),true);}
try{
 for(const route of routes)for(const [w,h] of correction?[[360,800]]:[[360,800],[768,900],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const [p,c]=await open(w,h,theme,route);
  assert.equal(await id(p,"source").inputValue(),sources[route]);
  const authored=JSON.parse(await readFile(new URL("../content/chapter-10/"+route+".json",import.meta.url),"utf8"));
  assert.match(await p.locator("main h1").textContent(),new RegExp("^"+copy[route].unit.replace(".","\\.")+" — "));
  const cue=p.locator(".reference-first-action");
  assert.equal(await cue.isVisible(),true);assert.equal(await cue.textContent(),copy[route].cue);
  for(const text of authored.before){
   const approved=p.locator("main .lesson-explanation").getByText(text,{exact:true});
   assert.equal(await approved.count(),1);assert.equal(await approved.isVisible(),true);
  }
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);
  const initial=await p.evaluate(()=>{const b=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});
    return {scrollY,w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,
      run:b(document.querySelector("#run").getBoundingClientRect()),editor:b(document.querySelector("#source-editor").getBoundingClientRect()),tools:document.querySelector("#workbench").dataset.toolsOpen};});
  assert.equal(initial.scrollY,0);assert.equal(initial.w,initial.scroll);assert.ok(initial.run.top>=0&&initial.run.bottom<=h);
  assert.equal(initial.tools,"false");
  assert.equal(await id(p,"debug").isVisible(),true);
  for(const n of ["project-assemble","project-link","step"])assert.equal(await id(p,n).isVisible(),false);
  const debug=await id(p,"debug").boundingBox();assert.equal(debug.y,initial.run.top);
  if(w===360){
   const visibleLines=await p.locator(".cm-content").evaluate(e=>{const a=e.closest(".cm-scroller").getBoundingClientRect();return [...e.querySelectorAll(".cm-line")].filter(l=>{const r=l.getBoundingClientRect();return r.top>=a.top&&r.bottom<=a.bottom}).map(l=>l.textContent);});
   for(const sourceLine of [route==="atomic-add"?".equ MODE,1":".equ MODE,0",".equ COUNT,1","counter: .dword 0"])assert.ok(visibleLines.includes(sourceLine),sourceLine+" must be initially visible");
   assert.ok(await cue.evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
  }
  console.log("INITIAL",route,w,theme,JSON.stringify(initial));
  if(out)await p.screenshot({path:out+"/initial-"+route+"-"+w+"-"+theme+".png"});
  if(correction&&w===360){
   // Existing same-editor scrolling reaches the relevant instructions without
   // a second view, hidden wrapper or new control; leave setup visible for Run.
   const target=route==="atomic-add"?/amoadd\.d\.aqrl/:/ld t2,0\(s1\)/;
   const editor=p.locator(".cm-content"),line=sources[route].split("\n").findIndex(l=>target.test(l));
   await editor.press("Control+Home");
   for(let i=0;i<line;i++)await editor.press("ArrowDown");
   await p.waitForFunction(pattern=>{
    const scroll=document.querySelector(".cm-scroller").getBoundingClientRect();
    return [...document.querySelectorAll(".cm-line")].some(e=>{
     const r=e.getBoundingClientRect();return new RegExp(pattern).test(e.textContent)&&r.top>=scroll.top&&r.bottom<=scroll.bottom;
    });
   },target.source);
   if(route==="two-harts-shared-word"){
    const sd=sources[route].split("\n").findIndex(l=>/sd t2,0\(s1\)/.test(l));
    for(let i=line;i<sd;i++)await editor.press("ArrowDown");
    await p.waitForFunction(()=>{const scroll=document.querySelector(".cm-scroller").getBoundingClientRect();return [...document.querySelectorAll(".cm-line")].some(e=>{const r=e.getBoundingClientRect();return /sd t2,0\(s1\)/.test(e.textContent)&&r.top>=scroll.top&&r.bottom<=scroll.bottom;});});
   }
   await editor.press("Control+Home");assert.equal(await id(p,"source").inputValue(),sources[route]);
  }
  await run(p,route==="atomic-add"?2:1,route+"-"+w+"-"+theme,w,h);
  await id(p,"pair-details").locator("summary").click();assert.equal(await id(p,"pair-memory").isVisible(),true);
  assert.match(await id(p,"pair-memory").textContent(),/done words \(32 bits each\): H0 1 · H1 1/);
  await id(p,"pair-details").locator("summary").click();
  await finish(p);await c.close();
 }
 if(!correction)for(const route of routes){
  const [p,c]=await open(1440,1000,"light",route);
  const cases=route==="atomic-add"?[[0,0,0],[5,0,10],[17,0,34],[3,7,13],[1,-1,1]]:[[1,7,8],[1,-1,0]];
  for(const [count,initial,expected] of cases){
   const s=sources[route].replace(".equ COUNT,1",".equ COUNT,"+count).replace("counter: .dword 0","counter: .dword "+initial);
   await edit(p,s);await run(p,expected,route+"-fresh-"+count+"-"+initial);
   const events=await id(p,"pair-events").locator("li").allTextContents();
   if(route==="atomic-add")assert.equal(events.filter(e=>e.includes(" amoadd at ")).length,count*2);
   else assert.match(events.slice(0,4).join(" "),/read.*read.*store.*store/);
   await finish(p);
  }
  await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),sources[route]);await c.close();
 }
 const [p,c]=await open(1440,1000,"light","atomic-add");
 // The same existing Tools reveals the optional build-only operations.
 const tools=p.getByRole("button",{name:"Tools",exact:true});
 await tools.click();assert.equal(await id(p,"project-assemble").isVisible(),true);assert.equal(await id(p,"project-link").isVisible(),true);
 await tools.click();assert.equal(await id(p,"project-assemble").isVisible(),false);
 if(!await id(p,"debug").isVisible())await p.getByRole("button",{name:"Tools",exact:true}).click();
 await id(p,"debug").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector("#pair-hart-select").disabled===false);
 const first=await live(p,"current").textContent();await id(p,"pair-hart-select").selectOption("1");await p.waitForFunction(()=>document.querySelector('[data-live-step=current]').textContent.includes("Selected H1"));
 assert.match(await id(p,"project-observation-status").textContent(),/holds the peer paused, not physical concurrent timing/);
 const peerBefore=await live(p,"inputs").textContent();await id(p,"step").click();await wait(p,"Paused");
 assert.equal(await live(p,"inputs").textContent(),peerBefore);assert.notEqual(await live(p,"current").textContent(),first);
 await id(p,"stop").click();await wait(p,"Stopped");assert.equal(await id(p,"chapter-live-step").isHidden(),true);
 if(!correction){
 await edit(p,sources["atomic-add"].replace(".equ COUNT,1",".equ COUNT,3").replace("counter: .dword 0","counter: .dword 7"));
 await run(p,13,"recovery");const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
 const pending=p.waitForEvent("download");await id(p,"download").click();const path=await(await pending).path(),parsed=await readProjectArchive(new Blob([await readFile(path)]),selected);
 assert.equal(parsed.files["lesson.s"],await id(p,"source").inputValue());assert.equal(parsed.files["lab.ld"],selected.files[1].source);assert.deepEqual(parsed.buildOptions,selected.buildOptions);
 await id(p,"project-import-input").setInputFiles(path);await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));
 assert.equal(await id(p,"chapter-live-step").isHidden(),true);await run(p,13,"archive-replay");await finish(p);await c.close();
 const [o,oc]=await open(360,800,"dark");
 await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});
 await oc.setOffline(true);
 for(const route of routes){await o.goto(base+"/lessons/"+route+"/");await run(o,route==="atomic-add"?2:1,"offline-"+route,360,800);await finish(o);}
 await oc.close();
 }else{
  await edit(p,sources["atomic-add"].replace("counter: .dword 0","counter: .dword 7"));
  await run(p,9,"corrected-current-edit");await finish(p);await c.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
