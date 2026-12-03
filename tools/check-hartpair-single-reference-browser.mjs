// Copyright © 2026 Christopher Snow
// Verified separate one-hart normal success and bounded ordinary positive runs.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4693",out=process.env.ARTIFACTS;
const folder=new URL("../content/chapter-10/reservation-retry/",import.meta.url);
const source=await readFile(new URL("lesson-single-hart.s",folder),"utf8"),twoSource=await readFile(new URL("lesson.s",folder),"utf8"),script=await readFile(new URL("lab.ld",folder),"utf8");
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
const id=(p,n)=>p.locator("#"+n),live=(p,k)=>p.locator('[data-live-step="'+k+'"]');
const wait=(p,n)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
const shot=(p,n)=>out?p.screenshot({path:out+"/"+n+".png"}):Promise.resolve();
async function open(theme="light",route="reservation-retry"){
 const c=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.message));if(route)await p.goto(base+"/lessons/"+route+"/");return[p,c];
}
async function geo(p,tag,initial=false){
 const g=await p.evaluate(()=>{const b=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{if(e.closest("[hidden]"))return [];const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(b)});const picker=document.querySelector("#pair-select-label");return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,run:b(document.querySelector("#run").getBoundingClientRect()),rows,picker:picker.hidden?null:b(picker.getBoundingClientRect())};});
 assert.equal(g.overflow,0);for(const r of [g.run,...g.rows,...(g.picker?[g.picker]:[])])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));
 if(initial)assert.equal(g.scroll,0);console.log("GEOMETRY",tag,JSON.stringify(g));await shot(p,tag);
}
async function single(p){
 await p.locator('[data-chapter-draft="single"]').click();await p.waitForFunction(()=>document.querySelector(".reference-first-action").textContent.includes("One hart reserves the counter address"));assert.equal(await id(p,"source").inputValue(),source);assert.equal(await id(p,"project-hart-count").inputValue(),"1");
 assert.equal(await id(p,"run").isEnabled(),true);assert.equal(await id(p,"pair-select-label").isHidden(),true);
 assert.match(await p.locator(".reference-first-action").textContent(),/One hart reserves the counter address/);
}
async function run(p,value,tag,g=false){
 await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(s=>document.querySelector('[data-live-step="destination"]').textContent==="t5 "+s+" · RAM "+s,String(value),{timeout:60000});
 assert.equal(await live(p,"last").textContent(),"Actual t4 = 0");assert.match(await live(p,"current").textContent(),/^One hart/);
 assert.equal(await id(p,"pair-select-label").isHidden(),true);assert.equal(await id(p,"project-hart-count").inputValue(),"1");
 assert.match(await id(p,"pair-registers").textContent(),/One hart.*t4 0/);
 assert.match(await id(p,"pair-events-note").textContent(),/^In the starter, t4 is SC status; t5 is the loaded value. Edited source may use these registers differently./);
 assert.doesNotMatch(await id(p,"chapter-live-step").textContent(),/SC status/);
 assert.match(await id(p,"pair-memory").textContent(),new RegExp("Actual counter "+value+" · .* · bytes "+value.toString(16).padStart(2,"0")+" 00 00 00 00 00 00 00"));
 console.log("SINGLE_ACTUAL",tag,await id(p,"pair-memory").textContent(),await id(p,"pair-registers").textContent());if(g)await geo(p,tag);
}
async function clear(p){assert.equal(await id(p,"pair-details").isHidden(),true);assert.equal(await id(p,"chapter-live-step").isHidden(),true)}
async function finish(p){await id(p,"continue").click();await wait(p,"Finished");await clear(p)}
try{
 for(const theme of ["light","dark"]){
  const [p,c]=await open(theme);await single(p);await p.evaluate(()=>scrollTo(0,0));await geo(p,"initial-"+theme,true);await run(p,1,"single-"+theme,true);
  await p.getByRole("link",{name:"Actual observation and trace",exact:true}).click();assert.equal(await id(p,"pair-details").getAttribute("open"),"");await finish(p);await c.close();
 }
 if(process.env.LABEL_ONLY){
  const [p,c]=await open();await single(p);const edited=source.replace("counter: .dword 0","counter: .dword 7");
  await p.locator(".cm-content").fill(edited);await run(p,8,"single-fresh",true);await finish(p);
  const assignment=edited.replace("sc.d.rl t4,t3,(s1)","li t4,0");assert.notEqual(assignment,edited);
  await p.locator(".cm-content").fill(assignment);await run(p,7,"single-raw-register-assignment",true);await finish(p);
  await c.close();assert.deepEqual(errors,[]);console.log("SINGLE_LITERAL_LABELS_PASS");
 }else{
 const [p,c]=await open();await single(p);
 const edited=source.replace("counter: .dword 0","counter: .dword 7");await p.locator(".cm-content").fill(edited);await run(p,8,"single-fresh",true);
 const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.single);
 const pending=p.waitForEvent("download");await id(p,"download").click();const path=await(await pending).path(),parsed=await readProjectArchive(new Blob([await readFile(path)]),selected);
 assert.equal(parsed.files["lesson-single-hart.s"],edited);assert.equal(parsed.files["lab.ld"],script);assert.equal(parsed.buildOptions.hartCount,1);assert.deepEqual(parsed.buildOptions,selected.buildOptions);
 await id(p,"project-import-input").setInputFiles(path);await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));await clear(p);
 await run(p,8,"single-archive");await id(p,"stop").click();await wait(p,"Stopped");await clear(p);
 const assignment=edited.replace("sc.d.rl t4,t3,(s1)","li t4,0");assert.notEqual(assignment,edited);
 await p.locator(".cm-content").fill(assignment);await run(p,7,"single-raw-register-assignment",true);await finish(p);
 await p.locator('[data-chapter-draft="explore"]').click();assert.equal(await id(p,"source").inputValue(),twoSource);assert.equal(await id(p,"project-hart-count").inputValue(),"2");
 await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector('[data-live-step="destination"]').textContent==="Shared counter 2");await finish(p);await c.close();
 // Stop at a real ordinary valid lock startup, then clean normal Run.
 // No deliberate nonterminating or fault program is executed here.
 const [l,lc]=await open("light","lock-acquire-release");await id(l,"debug").click();await wait(l,"Paused");
 await id(l,"stop").click();await wait(l,"Stopped");await clear(l);assert.match(await id(l,"project-observation-status").textContent(),/no current result/);
 await id(l,"run").click();await wait(l,"Paused");await l.waitForFunction(()=>document.querySelector('[data-live-step="destination"]').textContent==="Shared counter 2 · Lock 0");
 await l.getByRole("link",{name:"Actual observation and trace",exact:true}).click();assert.equal(await id(l,"pair-details").getAttribute("open"),"");assert.match((await id(l,"pair-events").locator("li").allTextContents()).join(" "),/acquire.*release/);
 await finish(l);await lc.close();console.log("LOCK_ORDINARY_STOP_NO_RESULT_AND_FRESH_PASS");
 const [o,oc]=await open("dark",null);await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 await o.goto(base+"/lessons/reservation-retry/");await single(o);await o.locator(".cm-content").fill(edited);await run(o,8,"offline-single",true);await finish(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("SINGLE_REFERENCE_PASS");
 }
}finally{await browser.close();}
