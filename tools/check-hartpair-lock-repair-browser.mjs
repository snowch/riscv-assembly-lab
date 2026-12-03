// Copyright © 2026 Christopher Snow
// Opt-in ordinary valid shared-word arithmetic and normal lock/release only.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4688",out=process.env.ARTIFACTS;
const path=(route,file)=>new URL("../content/chapter-10/"+route+"/"+file,import.meta.url);
const source=async(route,file="lesson.s")=>readFile(path(route,file),"utf8");
const load=async route=>JSON.parse(await readFile(new URL("../content/chapter-10/"+route+".json",import.meta.url),"utf8"));
const lock="lock-acquire-release",repair="shared-counter-repair";
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
const id=(p,n)=>p.locator("#"+n),live=(p,k)=>p.locator('[data-live-step="'+k+'"]'),draft=(p,k)=>p.locator('[data-chapter-draft="'+k+'"]').filter({visible:true}).first();
async function open(w=1440,h=1000,theme="light",route){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.message));if(route)await p.goto(base+"/lessons/"+route+"/");return [p,c];
}
const wait=(p,state)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,state,{timeout:60000});
const edit=async(p,s)=>{await p.locator(".cm-content").fill(s);assert.equal(await id(p,"chapter-live-step").isHidden(),true);};
const variant=(s,n,i)=>s.replace(".equ COUNT,1",".equ COUNT,"+n).replace("counter: .dword 0","counter: .dword "+i);
async function initial(p,route,theme){
 await p.waitForFunction(()=>!document.querySelector("#run").disabled);
 const author=await load(route);
 assert.equal(await id(p,"source").inputValue(),await source(route));
 const visible=p.locator("main .lesson-explanation").getByText(author.before[0],{exact:true});
 assert.equal(await visible.count(),1);assert.equal(await visible.isVisible(),true);
 assert.equal(await id(p,"project-assemble").isVisible(),false);assert.equal(await id(p,"project-link").isVisible(),false);
 const g=await p.evaluate(()=>({w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scrollY,run:document.querySelector("#run").getBoundingClientRect().toJSON(),debug:document.querySelector("#debug").getBoundingClientRect().toJSON(),source:document.querySelector("#source-editor").getBoundingClientRect().toJSON(),title:document.querySelector("h1").textContent,task:document.querySelector(".reference-first-action").textContent}));
 assert.equal(g.scrollY,0);assert.equal(g.overflow,0);assert.equal(g.run.top,g.debug.top);assert.ok(g.run.bottom<=g.h);assert.ok(g.task.includes("predict"));
 assert.match(g.title,route===lock?/^10\.4 /:/^10\.8 /);
 console.log("INITIAL",theme,route,JSON.stringify(g));
 if(out)await p.screenshot({path:out+"/initial-"+route+"-"+theme+".png"});
}
async function run(p,n,tag,isLock=false,geometry=false){
 await id(p,"run").click();await wait(p,"Paused");
 await p.waitForFunction(t=>document.querySelector('[data-live-step="destination"]').textContent===t,"Shared counter "+n+(isLock?" · Lock 0":""),{timeout:60000});
 const memory=await id(p,"pair-memory").textContent(),rows=await id(p,"pair-events").locator("li").allTextContents();
 assert.match(memory,/done words \(32 bits each\): H0 1 · H1 1/);
 if(isLock)assert.match(memory,/lock \(32 bits\) 0 .* bytes 00 00 00 00/);
 assert.match(await live(p,"current").textContent(),/Selected H0 PC/);assert.match(await live(p,"inputs").textContent(),/Peer H1/);
 if(geometry){
  const g=await p.evaluate(()=>{const b=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(b)});return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,run:b(document.querySelector("#run").getBoundingClientRect()),select:b(document.querySelector("#pair-hart-select").getBoundingClientRect()),rows};});
  assert.equal(g.overflow,0);for(const rect of [g.run,g.select,...g.rows])assert.ok(rect.top>=0&&rect.bottom<=g.h&&rect.left>=0&&rect.right<=g.w,JSON.stringify(g));
  console.log("GEOMETRY",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/"+tag+".png"});
 }
 console.log("ACTUAL",tag,memory,await live(p,"last").textContent(),JSON.stringify(rows));
 return rows;
}
async function finish(p){await id(p,"continue").click();await wait(p,"Finished");assert.equal(await id(p,"chapter-live-step").isHidden(),true);assert.equal(await id(p,"pair-details").isHidden(),true);}
function lockTrace(rows,n){
 for(const h of [0,1]){
  const own=rows.filter(r=>r.startsWith("H"+h+" "));
  if(n===0){assert.ok(!own.some(r=>/acquire|release/.test(r)));continue;}
  assert.ok(own.some(r=>/acquire.*returned old 0.*lock 0→1.*enters/.test(r)));
  assert.ok(own.some(r=>/read.*actual lock 1/.test(r)));
  assert.ok(own.some(r=>/store.*actual lock 1/.test(r)));
  assert.ok(own.some(r=>/release.*actual lock 1→0/.test(r)));
 }
}
async function refsDisabled(p,expected){for(const k of ["atomic-reference","lr-reference"])assert.equal(await draft(p,k).isDisabled(),expected);}
async function choose(p,k){await draft(p,k).click();assert.equal(await id(p,"chapter-live-step").isHidden(),true);}
async function exportDraft(p,key,src){
 const selected=await p.evaluate(k=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts[k],key);
 const pending=p.waitForEvent("download");await id(p,"download").click();const file=await(await pending).path();
 const parsed=await readProjectArchive(new Blob([await readFile(file)]),selected);
 assert.equal(parsed.files[selected.entry],src);assert.equal(parsed.files["lab.ld"],selected.files.find(f=>f.name==="lab.ld").source);
 assert.deepEqual(parsed.buildOptions,selected.buildOptions);
}
async function currentArtifact(p,src){
 const records=JSON.parse((await id(p,"project-assembly-records").textContent()).split("Full records")[1].trim());
 assert.equal(records.files[0].sha256,createHash("sha256").update(src).digest("hex"));
 const linked=JSON.parse((await id(p,"project-linked-records").textContent()).split("Full records")[1].trim());
 const pending=p.waitForEvent("download");await id(p,"download-elf").click();
 assert.equal(createHash("sha256").update(await readFile(await(await pending).path())).digest("hex"),linked.sha256);
 console.log("CURRENT_ARTIFACT",records.files[0],linked.sha256);
}
async function counterDisclosure(){
 const [r,rc]=await open(1440,1000,"light",repair);
 const broken=await source(repair),scaffold=await source(repair,"lesson-scaffold.s");
 const answer=/\b(?:amoadd|amoswap|lr\.d|sc\.d)\b/i;
 await initial(r,repair,"light");assert.doesNotMatch(await id(r,"source").inputValue(),answer);await refsDisabled(r,true);
 await exportDraft(r,"explore",broken);
 await run(r,1,"disclosure-broken");await currentArtifact(r,broken);await finish(r);await refsDisabled(r,true);
 await choose(r,"repair");assert.equal(await id(r,"source").inputValue(),scaffold);
 assert.doesNotMatch(await id(r,"source").inputValue(),answer);assert.match(scaffold,/# TODO: perform an indivisible increment/);
 await refsDisabled(r,true);await exportDraft(r,"repair",scaffold);
 const fixed=scaffold.replace("        nop","        amoadd.d.aqrl t2,t6,(s1)");
 await edit(r,fixed);await run(r,2,"disclosure-repaired");await currentArtifact(r,fixed);await refsDisabled(r,false);await finish(r);
 const triple=variant(fixed,5,0).replace("        amoadd.d.aqrl t2,t6,(s1)","        li t5,3\n        amoadd.d.aqrl t2,t5,(s1)");
 await edit(r,triple);await run(r,30,"disclosure-fresh");await currentArtifact(r,triple);await exportDraft(r,"repair",triple);await finish(r);
 for(const [key,file,op] of [["atomic-reference","lesson-atomic-reference.s",/amoadd\.d/],["lr-reference","lesson-lr-reference.s",/lr\.d[\s\S]*sc\.d/]]){
  await choose(r,key);const src=await source(repair,file);assert.equal(await id(r,"source").inputValue(),src);assert.match(src,op);await exportDraft(r,key,src);
 }
 await rc.close();assert.deepEqual(errors,[]);console.log("COUNTER_DISCLOSURE_PASS");
}
try{
 if(process.argv.includes("--only-counter-disclosure"))await counterDisclosure();
 else {
 for(const theme of ["light","dark"]){
  const [l,lc]=await open(360,800,theme,lock);await initial(l,lock,theme);lockTrace(await run(l,2,"lock-"+theme,true,true),1);
  await id(l,"pair-details").locator("summary").click();assert.equal(await id(l,"pair-memory").isVisible(),true);await id(l,"pair-details").locator("summary").click();await finish(l);await lc.close();
  const [r,rc]=await open(360,800,theme,repair);await initial(r,repair,theme);await refsDisabled(r,true);
  const wrong=await run(r,1,"lost-"+theme,false,true);assert.match(wrong.slice(0,4).join(" "),/read.*read.*store.*store/);await finish(r);await refsDisabled(r,true);
  await choose(r,"repair");const scaffold=await source(repair,"lesson-scaffold.s");assert.equal(await id(r,"source").inputValue(),scaffold);
  await edit(r,scaffold.replace("        nop","        amoadd.d.aqrl t2,t6,(s1)"));const fixed=await run(r,2,"repair-"+theme,false,true);assert.equal(fixed.filter(e=>e.includes(" amoadd at ")).length,2);
  await refsDisabled(r,false);await finish(r);await rc.close();
 }
 const [l,lc]=await open(1440,1000,"light",lock),lockSource=await source(lock);
 await id(l,"debug").click();await wait(l,"Paused");
 const peer=await live(l,"inputs").textContent();
 for(let i=0;i<40&&!/acquire/.test(await live(l,"last").textContent());i++){
  const previous=await live(l,"current").textContent();await id(l,"step").click();
  await l.waitForFunction(prev=>document.querySelector('[data-live-step="current"]').textContent!==prev,previous,{timeout:60000});
  await wait(l,"Paused");assert.equal(await live(l,"inputs").textContent(),peer);
 }
 assert.match(await live(l,"last").textContent(),/H0 acquire: lock 1/);
 assert.equal(await live(l,"destination").textContent(),"Shared counter 0 · Lock 1");
 await id(l,"pair-hart-select").selectOption("1");await l.waitForFunction(()=>document.querySelector('[data-live-step=current]').textContent.includes("Selected H1"));
 await id(l,"stop").click();await wait(l,"Stopped");assert.equal(await id(l,"pair-details").isHidden(),true);
 console.log("SELECTED_LOCK_STEP",peer,"actual H0 acquire, shared lock1, peer held, select H1 and Stop clears");
 for(const [n,i,expected] of [[0,0,0],[5,0,10],[17,0,34],[3,7,13],[1,-1,1]]){
  await edit(l,variant(lockSource,n,i));lockTrace(await run(l,expected,"lock-fresh-"+n+"-"+i,true),n);await finish(l);
 }
 await edit(l,variant(lockSource,5,0).replace("        addi t2,t2,1","        addi t2,t2,3"));
 const triple=await run(l,30,"lock-triple",true);lockTrace(triple,5);await finish(l);
 await lc.close();
 const [r,rc]=await open(1440,1000,"light",repair);
 await choose(r,"repair");const scaffold=await source(repair,"lesson-scaffold.s");
 await edit(r,scaffold.replace("        nop","        amoadd.d.aqrl t2,t6,(s1)"));await run(r,2,"repair-first");await finish(r);
 for(const [key,file,op] of [["atomic-reference","lesson-atomic-reference.s","amoadd"],["lr-reference","lesson-lr-reference.s","SC"]]){
  await choose(r,key);const src=await source(repair,file);assert.equal(await id(r,"source").inputValue(),src);
  for(const [n,i,expected] of [[0,0,0],[1,0,2],[5,0,10],[17,0,34],[3,7,13],[1,-1,1]]){
   await edit(r,variant(src,n,i));const events=await run(r,expected,key+"-"+n+"-"+i);
   if(n>0){assert.ok(events.some(e=>e.includes(" "+op+" at ")));if(op==="SC")assert.ok(events.some(e=>/SC.*status 0/.test(e)));}
   else assert.ok(!events.some(e=>e.includes(" "+op+" at ")));
   await finish(r);
  }
  const triple=op==="SC"?variant(src,5,0).replace("        addi t3,t2,1","        addi t3,t2,3"):variant(src,5,0).replace("        amoadd.d.aqrl t2,t6,(s1)","        li t5,3\n        amoadd.d.aqrl t2,t5,(s1)");
  await edit(r,triple);assert.ok((await run(r,30,key+"-triple")).some(e=>e.includes(" "+op+" at ")));
  await finish(r);
  const selected=await r.evaluate(k=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts[k],key);
  const pending=r.waitForEvent("download");await id(r,"download").click();const filePath=await(await pending).path();
  const parsed=await readProjectArchive(new Blob([await readFile(filePath)]),selected);
  assert.equal(parsed.files[selected.entry],triple);assert.equal(parsed.files["lab.ld"],selected.files.find(f=>f.name==="lab.ld").source);assert.deepEqual(parsed.buildOptions,selected.buildOptions);
  await id(r,"project-import-input").setInputFiles(filePath);await r.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));assert.equal(await id(r,"chapter-live-step").isHidden(),true);
  await run(r,30,key+"-archive");await finish(r);
 }
 await choose(r,"repair");assert.equal(await id(r,"source").inputValue(),scaffold.replace("        nop","        amoadd.d.aqrl t2,t6,(s1)"));await rc.close();
 // One ordinary prior result each because this adapter now decodes linked
 // operands; retain the previous complete viewport/runtime qualification.
 for(const [route,expected,check] of [["two-harts-shared-word",1,/read.*read.*store.*store/],["reservation-retry",2,/SC.*status 0/],["atomic-add",2,/amoadd/]]){
  const [p,c]=await open(1440,1000,"light",route);const rows=await run(p,expected,"prior-"+route);
  assert.match(rows.join(" "),check);await finish(p);await c.close();
 }
 const [o,oc]=await open(360,800,"dark");await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 await o.goto(base+"/lessons/"+lock+"/");await run(o,2,"offline-lock",true,true);await finish(o);
 await o.goto(base+"/lessons/"+repair+"/");await run(o,1,"offline-lost",false,true);await finish(o);await choose(o,"repair");
 await edit(o,(await source(repair,"lesson-scaffold.s")).replace("        nop","        amoadd.d.aqrl t2,t6,(s1)"));await run(o,2,"offline-repair",false,true);await finish(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("LOCK_REPAIR_POSITIVE_PASS");
 await counterDisclosure();
 }
}finally{await browser.close();}
