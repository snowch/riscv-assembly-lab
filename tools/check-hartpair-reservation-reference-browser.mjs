// Bounded opt-in 10.2 ordinary valid LR/SC reference; no separate runtime.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4676",out=process.env.ARTIFACTS;
const route="reservation-retry",source=await readFile(new URL("../content/chapter-10/reservation-retry/lesson.s",import.meta.url),"utf8");
const authored=JSON.parse(await readFile(new URL("../content/chapter-10/reservation-retry.json",import.meta.url),"utf8"));
const cue="LR reads and reserves the word. SC status 0 writes; nonzero means retry. Each hart adds 1 to shared 0: predict RAM.";
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:["--no-sandbox"],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}),errors=[];
const id=(p,n)=>p.locator("#"+n),live=(p,k)=>p.locator('[data-live-step="'+k+'"]');
async function open(w=1440,h=1000,theme="light",lesson=route){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,
   storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.message));if(lesson)await p.goto(base+"/lessons/"+lesson+"/");return [p,c];
}
const wait=(p,word)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,word,{timeout:60000});
const shot=(p,tag)=>out?p.screenshot({path:out+"/"+tag+".png"}):Promise.resolve();
async function geometry(p,initial=false){
 return p.evaluate(initial=>{
  const b=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});
  const rows=initial?[]:[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(b)});
  return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,scrollY,run:b(document.querySelector("#run").getBoundingClientRect()),
    debug:b(document.querySelector("#debug").getBoundingClientRect()),editor:b(document.querySelector("#source-editor").getBoundingClientRect()),
    select:initial?null:b(document.querySelector("#pair-hart-select").getBoundingClientRect()),rows};
 },initial);
}
function inside(g,rows){assert.equal(g.scroll,g.w);for(const r of rows)assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,JSON.stringify(g));}
function currentSource(count,initial){return source.replace(".equ COUNT,1",".equ COUNT,"+count).replace("counter: .dword 0","counter: .dword "+initial);}
async function run(p,n,tag,gated=false){
 await id(p,"run").click();await wait(p,"Paused");
 await p.waitForFunction(s=>document.querySelector('[data-live-step="destination"]').textContent==="Shared counter "+s,String(n),{timeout:60000});
 assert.match(await live(p,"current").textContent(),/Selected H0 PC/);assert.match(await live(p,"inputs").textContent(),/Peer H1.*paused/);
 assert.match(await id(p,"pair-memory").textContent(),/done words \(32 bits each\): H0 1 · H1 1/);
 const g=await geometry(p);
 if(gated)inside(g,[g.run,g.select,...g.rows]);
 console.log("RESERVATION_RESULT",tag,await live(p,"last").textContent(),await id(p,"pair-memory").textContent(),JSON.stringify(g));
 if(gated)await shot(p,tag);
}
async function events(p,count,requireRetry=false){
 const entries=await id(p,"pair-events").locator("li").allTextContents();
 const lr=[],sc=[];
 for(const [index,row] of entries.entries()){
  let m=row.match(/^H(\d) LR at .* · read (-?\d+) · actual RAM (-?\d+)→(-?\d+) · reservation (0x[0-9a-f]+)$/);
  if(m){assert.equal(m[2],m[3]);assert.equal(m[3],m[4]);lr.push({index,hart:m[1],old:Number(m[2])});continue;}
  m=row.match(/^H(\d) SC at .* · candidate (-?\d+) · status (-?\d+) · actual RAM (-?\d+)→(-?\d+)( · peer reservation cleared)?$/);
  if(m){const item={index,hart:m[1],candidate:Number(m[2]),status:Number(m[3]),before:Number(m[4]),after:Number(m[5]),peerCleared:Boolean(m[6])};
    if(item.status===0)assert.equal(item.after,item.before+1);
    else{assert.equal(item.after,item.before);assert.equal(item.peerCleared,false);}
    sc.push(item);}
 }
 assert.equal(sc.filter(e=>e.status===0).length,count*2);
 const failures=sc.filter(e=>e.status!==0);
 if(requireRetry){assert.ok(failures.length>0,"ordinary schedule should record an actual retry in this exact starter");assert.ok(sc.some(e=>e.peerCleared));}
 for(const fail of failures)assert.ok(lr.some(e=>e.hart===fail.hart&&e.index>fail.index),"actual fresh LR after failed SC");
 assert.equal(lr.length,sc.length);
 console.log("RESERVATION_EVENTS",count,JSON.stringify({lr,sc}));
}
async function finish(p){
 await id(p,"continue").click();await wait(p,"Finished");
 assert.equal(await id(p,"chapter-live-step").isHidden(),true);assert.equal(await id(p,"pair-details").isHidden(),true);
}
async function clear(p){assert.equal(await id(p,"chapter-live-step").isHidden(),true);assert.equal(await id(p,"pair-details").isHidden(),true);}
try{
 for(const [w,h] of [[360,800],[768,900],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const [p,c]=await open(w,h,theme);
  assert.equal(await id(p,"source").inputValue(),source);
  assert.match(await p.locator("h1").textContent(),/^10\.2 — Reservation and retry/);
  assert.equal(await p.locator(".reference-first-action").textContent(),cue);
  assert.equal(await p.locator("main .lesson-explanation").getByText(authored.before[0],{exact:true}).count(),1);
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);
  const init=await geometry(p,true);inside(init,[init.run,init.debug]);assert.equal(init.scrollY,0);assert.equal(init.run.top,init.debug.top);
  assert.equal(await id(p,"step").isVisible(),false);
  console.log("RESERVATION_INITIAL",w,theme,JSON.stringify(init));await shot(p,"initial-"+w+"-"+theme);
  if(w===360){
   const editor=p.locator(".cm-content"),line=source.split("\n").findIndex(l=>/lr\.d\.aq/.test(l));
   const visible=await editor.evaluate(e=>{const a=e.closest(".cm-scroller").getBoundingClientRect();return [...e.querySelectorAll(".cm-line")].filter(l=>{const r=l.getBoundingClientRect();return r.top>=a.top&&r.bottom<=a.bottom}).map(l=>l.textContent);});
   for(const v of [".equ MODE,1",".equ COUNT,1","counter: .dword 0"])assert.ok(visible.includes(v));
   await editor.press("Control+Home");for(let i=0;i<line;i++)await editor.press("ArrowDown");
   await p.waitForFunction(()=>{const a=document.querySelector(".cm-scroller").getBoundingClientRect();return [...document.querySelectorAll(".cm-line")].some(e=>/lr\.d\.aq/.test(e.textContent)&&e.getBoundingClientRect().bottom<=a.bottom&&e.getBoundingClientRect().top>=a.top);});
   for(let i=0;i<2;i++)await editor.press("ArrowDown");
   await p.waitForFunction(()=>{const a=document.querySelector(".cm-scroller").getBoundingClientRect();return [...document.querySelectorAll(".cm-line")].some(e=>/sc\.d\.rl/.test(e.textContent)&&e.getBoundingClientRect().bottom<=a.bottom&&e.getBoundingClientRect().top>=a.top);});
   await editor.press("Control+Home");assert.equal(await id(p,"source").inputValue(),source);
  }
  await run(p,2,"result-"+w+"-"+theme,true);await events(p,1,true);
  await id(p,"pair-details").locator("summary").click();assert.ok(await id(p,"pair-registers").isVisible());
  assert.match(await id(p,"pair-registers").textContent(),/t3.*t4.*reservation/);
  if(w===360){await id(p,"pair-details").scrollIntoViewIfNeeded();await shot(p,"details-"+w+"-"+theme);}
  await finish(p);await c.close();
 }
 const [p,c]=await open();
 for(const [count,initial,expected] of [[0,0,0],[5,0,10],[17,0,34],[3,7,13],[1,-1,1]]){
  await p.locator(".cm-content").fill(currentSource(count,initial));await clear(p);
  await run(p,expected,"fresh-"+count+"-"+initial);await events(p,count);
  if(count===0)assert.match(await live(p,"last").textContent(),/No LR\/SC observed/);
  await finish(p);
 }
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),source);
 const editor=p.locator(".cm-content"),lrLine=source.split("\n").findIndex(l=>/lr\.d\.aq/.test(l));
 await editor.press("Control+Home");for(let i=0;i<lrLine+2;i++)await editor.press("ArrowDown");
 await id(p,"debug").click();await wait(p,"Paused");
 const peer=await live(p,"inputs").textContent();
 async function step(){
  const prior=await live(p,"current").textContent();await id(p,"step").click();
  await p.waitForFunction(prior=>document.querySelector('[data-live-step=current]').textContent!==prior,prior,{timeout:60000});
  await wait(p,"Paused");assert.equal(await live(p,"inputs").textContent(),peer);
 }
 for(let n=0;n<40&&!/H0 LR/.test(await live(p,"last").textContent());n++)await step();
 assert.match(await live(p,"last").textContent(),/H0 LR read 0 · reserved/);
 assert.match(await id(p,"pair-registers").textContent(),/Hart 0.*reservation 0x/);
 await step();await step();
 assert.match(await live(p,"last").textContent(),/H0 SC status 0 · RAM 0→1/);
 assert.equal(await live(p,"destination").textContent(),"Shared counter 1");
 await shot(p,"selected-lr-sc-step");
 await id(p,"pair-hart-select").selectOption("1");await p.waitForFunction(()=>document.querySelector('[data-live-step=current]').textContent.includes("Selected H1"));
 await id(p,"stop").click();await wait(p,"Stopped");await clear(p);
 const edited=currentSource(3,7);
 await p.locator(".cm-content").fill(edited);await run(p,13,"archive-before");
 const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
 const pending=p.waitForEvent("download");await id(p,"download").click();const path=await(await pending).path(),parsed=await readProjectArchive(new Blob([await readFile(path)]),selected);
 assert.equal(parsed.files["lesson.s"],edited);assert.equal(parsed.files["lab.ld"],selected.files[1].source);assert.deepEqual(parsed.buildOptions,selected.buildOptions);
 await id(p,"project-import-input").setInputFiles(path);await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));
 await clear(p);await run(p,13,"archive-replay");
 await p.locator(".cm-content").fill(source);await clear(p);await run(p,2,"edit-recovery");await finish(p);await c.close();
 // Small shared-observer regression, not the unchanged earlier full matrix.
 for(const [lesson,n] of [["two-harts-shared-word",1],["atomic-add",2]]){
  const [r,rc]=await open(360,800,"light",lesson);await run(r,n,"prior-"+lesson,true);await finish(r);await rc.close();
 }
 const [o,oc]=await open(360,800,"dark",null);
 await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});
 await oc.setOffline(true);await o.goto(base+"/lessons/"+route+"/");
 await run(o,2,"offline-reservation",true);await events(o,1,true);await finish(o);await oc.close();
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
