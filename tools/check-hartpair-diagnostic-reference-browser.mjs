// Bounded opt-in 10.2 separate authored one-attempt diagnostic; no separate runtime.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4676",out=process.env.ARTIFACTS;
const route="reservation-retry",source=await readFile(new URL("../content/chapter-10/reservation-retry/lesson.s",import.meta.url),"utf8");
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

const diagnostic=await readFile(new URL("../content/chapter-10/reservation-retry/lesson-failure-diagnostic.s",import.meta.url),"utf8");
const diagnosticCue="H0 reserves the shared word. H1 writes 42. Predict H0 SC status and the preserved RAM.";
async function selectDiagnostic(p){
 await p.locator('[data-chapter-draft="diagnostic"]').click();
 await p.waitForFunction(()=>document.querySelector(".reference-first-action").textContent.includes("H1 writes 42"));
 assert.equal(await id(p,"source").inputValue(),diagnostic);
 assert.equal(await p.locator(".reference-first-action").textContent(),diagnosticCue);
 await p.waitForFunction(()=>!document.querySelector("#run").disabled);
}
async function clear(p){assert.equal(await id(p,"chapter-live-step").isHidden(),true);assert.equal(await id(p,"pair-details").isHidden(),true);}
async function finish(p){await id(p,"continue").click();await wait(p,"Finished");await clear(p);}
async function run(p,initial,written,tag,gate=false){
 await id(p,"run").click();await wait(p,"Paused");
 await p.waitForFunction(s=>document.querySelector('[data-live-step="destination"]').textContent==="Shared counter "+s,String(written),{timeout:60000});
 const summary=await live(p,"last").textContent(),status=summary.match(/^Last H0 SC status (-?\d+) · RAM (-?\d+)→(-?\d+)$/)??summary.match(/^H0 SC status (-?\d+) · RAM (-?\d+)→(-?\d+)$/);
 assert.ok(status,summary);assert.notEqual(Number(status[1]),0);assert.equal(Number(status[2]),written);assert.equal(Number(status[3]),written);
 assert.equal(await live(p,"current").textContent(),"H0 LR read "+initial);assert.equal(await live(p,"inputs").textContent(),"H1 stored "+written);
 const memory=await id(p,"pair-memory").textContent();
 assert.match(memory,/handshake \(32 bits each\): ready 1 · done 1.*bytes 01 00 00 00 01 00 00 00/);
 assert.ok(memory.includes("Shared counter "+written+" ·"));
 const events=await id(p,"pair-events").locator("li").allTextContents();assert.equal(events.length,4);
 assert.match(events[0],new RegExp("^H0 LR at .* · read "+initial+" · actual RAM "+initial+"→"+initial+" · reservation "));
 assert.match(events[1],new RegExp("^H1 store at .* · actual RAM "+initial+"→"+written+" · peer reservation cleared$"));
 assert.match(events[2],new RegExp("^H0 SC at .* · candidate "+(initial+1)+" · status "+status[1]+" · actual RAM "+written+"→"+written+"$"));
 assert.match(events[3],new RegExp("^H0 read at .* · returned "+written+" · actual RAM before "+written+" / after "+written+"$"));
 assert.match(await id(p,"pair-events-note").textContent(),/separate one-attempt diagnostic, not the retry loop/);
 assert.match(await id(p,"pair-registers").textContent(),/Hart 0.*t4 .*t5 /);
 const g=await geometry(p);if(gate){inside(g,[g.run,g.select,...g.rows]);await shot(p,tag);}
 console.log("DIAGNOSTIC_RESULT",tag,summary,memory,JSON.stringify(events),JSON.stringify(g),await id(p,"pair-registers").textContent());
}
try{
 for(const [w,h] of [[360,800],[1440,1000]])for(const theme of ["light","dark"]){
  const [p,c]=await open(w,h,theme);assert.equal(await id(p,"source").inputValue(),source);
  await selectDiagnostic(p);
  const g=await geometry(p,true);inside(g,[g.run,g.debug]);assert.equal(g.run.top,g.debug.top);assert.ok(g.run.top-g.editor.bottom<12);
  console.log("DIAGNOSTIC_INITIAL",w,theme,JSON.stringify(g));await shot(p,"initial-"+w+"-"+theme);
  await run(p,0,42,"result-"+w+"-"+theme,true);
  if(w===360){await id(p,"pair-details").locator("summary").click();await id(p,"pair-details").scrollIntoViewIfNeeded();await shot(p,"details-"+w+"-"+theme);}
  await finish(p);await c.close();
 }
 const [p,c]=await open();await selectDiagnostic(p);await run(p,0,42,"before-edit");
 const edited=diagnostic.replace("counter: .dword 0","counter: .dword 7").replace(/li t5, ?42/,"li t5, 99");
 assert.notEqual(edited,diagnostic);await p.locator(".cm-content").fill(edited);await clear(p);await run(p,7,99,"edited");
 const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.diagnostic);
 const pending=p.waitForEvent("download");await id(p,"download").click();const path=await(await pending).path(),parsed=await readProjectArchive(new Blob([await readFile(path)]),selected);
 assert.equal(parsed.files["lesson-failure-diagnostic.s"],edited);assert.equal(parsed.files["lab.ld"],selected.files.find(x=>x.name==="lab.ld").source);assert.deepEqual(parsed.buildOptions,selected.buildOptions);
 await id(p,"project-import-input").setInputFiles(path);await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));
 await clear(p);await run(p,7,99,"archive-replay");await id(p,"stop").click();await wait(p,"Stopped");await clear(p);
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),diagnostic);await run(p,0,42,"restored");await finish(p);
 await p.locator('[data-chapter-draft="explore"]').click();assert.equal(await id(p,"source").inputValue(),source);assert.equal(await p.locator(".reference-first-action").textContent(),cue);
 await id(p,"run").click();await wait(p,"Paused");assert.equal(await live(p,"destination").textContent(),"Shared counter 2");await finish(p);await c.close();
 const [o,oc]=await open(360,800,"dark",null);
 await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});
 await oc.setOffline(true);await o.goto(base+"/lessons/"+route+"/");await selectDiagnostic(o);await run(o,0,42,"offline-diagnostic",true);await finish(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("DIAGNOSTIC_PASS");
}finally{await browser.close();}
