// Copyright © 2026 Christopher Snow
// Opt-in ordinary valid shared-word arithmetic and normal lock/release only.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {chromium} from "/workspace/riscv-assembly-lab/node_modules/@playwright/test/index.mjs";
import {readProjectArchive} from "/dev/shm/chapter10-reference-delivery/site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4688",out=process.env.ARTIFACTS;
const path=(route,file)=>new URL("file:///dev/shm/chapter10-reference-delivery/content/chapter-10/"+route+"/"+file,import.meta.url);
const source=async(route,file="lesson.s")=>readFile(path(route,file),"utf8");
const load=async route=>JSON.parse(await readFile(new URL("file:///dev/shm/chapter10-reference-delivery/content/chapter-10/"+route+".json",import.meta.url),"utf8"));
const lock="lock-acquire-release",repair="shared-counter-repair";
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:["--no-sandbox"]}),errors=[];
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
try{
 const [o,oc]=await open(360,800,"dark");await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 process.kill(Number(process.env.OWN_SERVER_PID),"SIGTERM");
 await new Promise(r=>setTimeout(r,250));
 console.log("OFFLINE_SERVER_STOPPED",process.env.OWN_SERVER_PID);
 await o.goto(base+"/lessons/"+lock+"/");await run(o,2,"disconnected-lock",true,true);await finish(o);
 await o.goto(base+"/lessons/"+repair+"/");await run(o,1,"disconnected-lost",false,true);await finish(o);await choose(o,"repair");
 await edit(o,(await source(repair,"lesson-scaffold.s")).replace("        nop","        amoadd.d.aqrl t2,t6,(s1)"));await run(o,2,"disconnected-repair",false,true);await finish(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("DISCONNECTED_POSITIVE_PASS");
}finally{await browser.close();}
