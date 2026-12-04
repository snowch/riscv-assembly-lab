// Copyright © 2026 Christopher Snow
// Current complete XII learner journey, ordinary bounded counter values only.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4710",out=process.env.ARTIFACTS;
const sha=x=>createHash("sha256").update(x).digest("hex");
const read=(id,file="lesson.s")=>readFile(new URL("../content/chapter-12/"+id+"/"+file,import.meta.url),"utf8");
const routes=["boot-print","startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"],route=routes.at(-1);
const src=await read(route),ld=await read(route,"lab.ld"),fresh=(n,d)=>src.replace("COUNT,3","COUNT,"+n).replace("DELTA,10000","DELTA,"+d);
const serial=n=>Array.from({length:n},(_,i)=>i+1+"\n").join("");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
if(out)await mkdir(out,{recursive:true});
const id=(p,n)=>p.locator("#"+n),wait=(p,n)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
async function open(theme="light",w=360,h=800){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();p.on("pageerror",e=>errors.push(e.message));return[p,c];
}
async function geometry(p,tag,initial=false,requireAction=true){
 const g=await p.evaluate(()=>{const box=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right}),r=s=>box(document.querySelector(s).getBoundingClientRect());const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{if(e.closest("[hidden]"))return [];const range=document.createRange();range.selectNodeContents(e);return [...range.getClientRects()].map(box);});return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,run:r("#run"),debug:r("#debug"),editor:r("#source-editor"),rows};});
 assert.equal(g.overflow,0);if(requireAction)for(const r of [g.run,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));if(initial){assert.equal(g.scroll,0);assert.equal(g.run.top,g.debug.top);assert.ok(g.run.top-g.editor.bottom<12);}
 console.log("GEOMETRY",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
async function navigate(p,n,tag){
 await p.goto(base+"/lessons/"+n+"/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);assert.equal(await id(p,"source").inputValue(),await read(n));assert.equal(await id(p,"project-assemble").isHidden(),true);
 await geometry(p,tag,true);
}
async function edit(p,source){
 await p.locator(".cm-content").fill(source);assert.equal(await id(p,"typed-current-result").isHidden(),true);assert.equal(await id(p,"typed-current-details").isHidden(),true);
 await p.locator(".cm-content").press("Control+Home");await p.evaluate(()=>scrollTo(0,0));
}
async function run(p,n,d,tag){
 const source=fresh(n,d);
 if(await id(p,"source").inputValue()!==source)await edit(p,source);
 await id(p,"run").click();await wait(p,"Paused");await id(p,"typed-current-result").waitFor({state:"visible"});
 const result=await id(p,"typed-current-result").textContent(),rows=await id(p,"typed-current-rows").locator("li").allTextContents(),observed=await id(p,"typed-current-uart").textContent();
 assert.ok(result.includes("Actual IRQ entries "+n+" · s0 "+n+" · s1 "+n+" · s2 "+n),result);
 assert.ok(serial(n).startsWith(observed),JSON.stringify(observed));
 assert.ok(result.includes("Actual UART so far: "+observed.length+" "+(observed.length===1?"byte":"bytes")+" · "+JSON.stringify(observed)),result);
 assert.ok(rows.some(x=>x==="Selected COUNT "+n+" · DELTA "+d));
 assert.equal(rows.filter(x=>x.startsWith("Actual handler entry PC")).length,n);
 assert.ok(rows.some(x=>x.startsWith("Actual checkpoint s0 "+n+" · s1 "+n+" · s2 "+n+" · SP ")));
 if(n===0)assert.ok(rows.some(x=>x.includes("COUNT0: compare readback/disarm not observed; no compare claim.")));
 else assert.ok(rows.some(x=>x.includes("Actual result compare readback 0xffffffffffffffff")));
 const records=k=>id(p,k).textContent().then(x=>JSON.parse(x.split("Full records")[1].trim()));
 const obj=await records("project-assembly-records"),elf=await records("project-linked-records");
 assert.deepEqual(obj.files,[{name:"lesson.s",sha256:sha(source)},{name:"lab.ld",sha256:sha(ld)}]);assert.match(await id(p,"typed-current-identity").textContent(),new RegExp(elf.sha256));
 console.log("ACTUAL_CHECKPOINT",tag,result,JSON.stringify(observed),JSON.stringify(rows),await id(p,"typed-current-identity").textContent());
 await geometry(p,tag);
 return elf.sha256;
}
async function finish(p,n,tag){
 await id(p,"continue").click();await wait(p,"Finished");await id(p,"typed-current-result").waitFor({state:"visible"});
 const actual=await id(p,"typed-current-result").textContent(),rows=await id(p,"typed-current-rows").locator("li").allTextContents();
 assert.ok(actual.includes("Actual IRQ entries "+n+" · at result s0 "+n+" · s1 "+n+" · s2 "+n),actual);
 assert.ok(actual.includes("Final actual UART: "+serial(n).length+" "+(serial(n).length===1?"byte":"bytes")+" · "+JSON.stringify(serial(n))),actual);
 assert.equal(await id(p,"typed-current-uart").textContent(),serial(n));
 assert.ok(rows.some(x=>x.includes("No additional handler entry observed during bounded 1000-cycle park interval; not physical timing")));
 if(n===0)assert.ok(rows.some(x=>x.includes("COUNT0: compare readback/disarm not observed; no compare claim.")));
 else assert.ok(rows.some(x=>x.includes("Actual park compare readback 0xffffffffffffffff")));
 console.log("ACTUAL_PARK",tag,actual,JSON.stringify(rows));
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await geometry(p,"park-"+tag,false);
}
async function exportCurrent(p,n,d,elf){
 if(await id(p,"download").isHidden())await id(p,"workspace-tools-toggle").click();
 const cfg=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
 let pending=p.waitForEvent("download");await id(p,"download").click();let file=await(await pending).path();const parsed=await readProjectArchive(new Blob([await readFile(file)]),cfg);
 assert.equal(parsed.files["lesson.s"],fresh(n,d));assert.equal(parsed.files["lab.ld"],ld);assert.deepEqual(parsed.buildOptions,cfg.buildOptions);
 pending=p.waitForEvent("download");await id(p,"download-elf").click();assert.equal(sha(await readFile(await(await pending).path())),elf);
 if(await id(p,"workspace-tools-dock").isVisible())await id(p,"workspace-tools-toggle").click();
 return file;
}
async function concept(p,tag){
 const c=id(p,"typed-counter-concept");assert.equal(await c.isVisible(),true);
 assert.match(await c.textContent(),/Conceptual roles \(not the current trace\).*Handler:.*rearm.*disarm.*Main:.*printed count.*if an increment were omitted.*no missing-increment or non-progress variant runs/s);
 await c.scrollIntoViewIfNeeded();if(out)await p.screenshot({path:out+"/concept-"+tag+".png"});
 await p.evaluate(()=>scrollTo(0,0));
}
try{
 if(process.env.IMPORT_ONLY){
  const [p,c]=await open("dark",360,800);
  await navigate(p,route,"import-initial");
  const elf=await run(p,1,100000,"import-export");
  const archive=await exportCurrent(p,1,100000,elf);
  await finish(p,1,"import-export");
  await edit(p,fresh(5,1000));
  await id(p,"project-import-input").setInputFiles(archive);
  await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));
  assert.equal(await id(p,"source").inputValue(),fresh(1,100000));
  assert.equal(await id(p,"typed-current-result").isHidden(),true);
  await id(p,"project-file-picker").selectOption("lab.ld");assert.equal(await id(p,"source").inputValue(),ld);
  await id(p,"project-file-picker").selectOption("lesson.s");
  await p.evaluate(()=>scrollTo(0,0));
  assert.equal(await run(p,1,100000,"import-replayed"),elf);
  await finish(p,1,"import-replayed");await c.close();
  assert.deepEqual(errors,[]);console.log("CHAPTER_XII_COUNTER_IMPORT_REPLAY_PASS");
 }else{
 if(!process.env.COUNTER_ONLY){
 const [journey,jc]=await open("light",360,800);
 await journey.goto(base+"/");await id(journey,"course-contents").locator(":scope > summary").click();await id(journey,"chapter-12").locator("summary").click();
 assert.deepEqual(await id(journey,"chapter-12").locator("a").evaluateAll(a=>a.map(e=>e.getAttribute("href"))),routes.map(r=>"./lessons/"+r+"/"));
 await id(journey,"chapter-12").locator("a").first().click();
 for(const [i,r] of routes.entries()){
  await journey.waitForURL("**/lessons/"+r+"/");await journey.waitForFunction(()=>!document.querySelector("#run").disabled);
  assert.equal(await id(journey,"source").inputValue(),await read(r));
  const data=await journey.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent));
  assert.equal(data.unit,"12."+(i+1));assert.equal(data.foldSource,false);
  await id(journey,"project-file-picker").selectOption("lab.ld");assert.equal(await id(journey,"source").inputValue(),await read(r,"lab.ld"));await id(journey,"project-file-picker").selectOption("lesson.s");
  await journey.evaluate(()=>scrollTo(0,0));await geometry(journey,"journey-"+r,true);
  assert.equal(await journey.locator("#workbench").count(),1);
  if(i+1<routes.length)await journey.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();
 }
 console.log("CANONICAL_XII_ACTUAL_JOURNEY_PASS");await jc.close();
 }
 const cases=[[360,800,"light",3,10000],[360,800,"dark",9,100000],[768,1024,"light",0,1000],[768,1024,"dark",1,1000],[1024,900,"light",5,10000],[1024,900,"dark",3,100000],[1440,1000,"light",9,1000],[1440,1000,"dark",1,100000]];
 for(const [w,h,theme,n,d] of cases){
  const [p,c]=await open(theme,w,h),tag=w+"-"+theme+"-count"+n;
  await navigate(p,route,"initial-"+tag);if(w===360||w===1440)await concept(p,tag);
  const elf=await run(p,n,d,tag);
  if(w===360){
   await p.getByRole("link",{name:"Detailed current observations"}).click();assert.equal(await id(p,"typed-current-details").getAttribute("open"),"");
   if(out)await p.screenshot({path:out+"/detail-"+tag+".png"});
   await p.evaluate(()=>scrollTo(0,0));
  }
  if(n===9&&w===360)await exportCurrent(p,n,d,elf);
  await finish(p,n,tag);
  if(w===360&&theme==="light"){
   await edit(p,fresh(5,1000));assert.equal(await id(p,"typed-current-rows").textContent(),"");assert.equal(await id(p,"typed-counter-concept").isVisible(),true);await run(p,5,1000,"stale-fresh");await id(p,"stop").click();await wait(p,"Stopped");
   assert.equal(await id(p,"typed-current-result").isHidden(),true);assert.equal(await id(p,"typed-current-rows").textContent(),"");assert.equal(await id(p,"typed-counter-concept").isVisible(),true);
   await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),src);
  }
  await c.close();
 }
 const [o,oc]=await open("dark");
 await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 await navigate(o,route,"offline-initial");await run(o,0,100000,"offline-zero");await finish(o,0,"offline-zero");await oc.close();
 assert.deepEqual(errors,[]);console.log("CHAPTER_XII_COUNTER_INTEGRATED_PASS");
 }
}finally{await browser.close();}
