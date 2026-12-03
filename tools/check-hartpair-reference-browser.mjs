// Copyright © 2026 Christopher Snow
// Opt-in actual shared learner reference only; no Chapter X public activation.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4671",out=process.env.ARTIFACTS;
const routes=["two-harts-shared-word","atomic-add"],sources=Object.fromEntries(await Promise.all(routes.map(async id=>[id,await readFile(new URL("../content/chapter-10/"+id+"/lesson.s",import.meta.url),"utf8")])));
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
 const data=await id(p,"pair-memory").textContent();assert.match(data,/done 0x0000000100000001/);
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
 for(const route of routes)for(const [w,h] of [[360,800],[768,900],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const [p,c]=await open(w,h,theme,route);
  assert.equal(await id(p,"source").inputValue(),sources[route]);
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);
  const initial=await p.evaluate(()=>{const b=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});
    return {scrollY,w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,
      run:b(document.querySelector("#run").getBoundingClientRect()),editor:b(document.querySelector("#source-editor").getBoundingClientRect()),tools:document.querySelector("#workbench").dataset.toolsOpen};});
  assert.equal(initial.scrollY,0);assert.equal(initial.w,initial.scroll);assert.ok(initial.run.top>=0&&initial.run.bottom<=h);
  console.log("INITIAL",route,w,theme,JSON.stringify(initial));
  if(out)await p.screenshot({path:out+"/initial-"+route+"-"+w+"-"+theme+".png"});
  await run(p,route==="atomic-add"?2:1,route+"-"+w+"-"+theme,w,h);
  await finish(p);await c.close();
 }
 for(const route of routes){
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
 if(!await id(p,"debug").isVisible())await p.getByRole("button",{name:"Tools",exact:true}).click();
 await id(p,"debug").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector("#pair-hart-select").disabled===false);
 const first=await live(p,"current").textContent();await id(p,"pair-hart-select").selectOption("1");await p.waitForFunction(()=>document.querySelector('[data-live-step=current]').textContent.includes("Selected H1"));
 const peerBefore=await live(p,"inputs").textContent();await id(p,"step").click();await wait(p,"Paused");
 assert.equal(await live(p,"inputs").textContent(),peerBefore);assert.notEqual(await live(p,"current").textContent(),first);
 await id(p,"stop").click();await wait(p,"Stopped");assert.equal(await id(p,"chapter-live-step").isHidden(),true);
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
 await oc.close();assert.deepEqual(errors,[]);
}finally{await browser.close();}
