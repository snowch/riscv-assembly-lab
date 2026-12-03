// Copyright © 2026 Christopher Snow
// Ordinary finite authored fork, sleep, wait and normal user code checkpoints.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
const base=process.env.BASE_URL??"http://127.0.0.1:4697",out=process.env.ARTIFACTS;
const starter=await readFile(new URL("../content/chapter-11/timer-context-switch.s",import.meta.url),"utf8");
const authored=JSON.parse(await readFile(new URL("../content/chapter-11/timer-context-switch.json",import.meta.url),"utf8"));
const sha=x=>createHash("sha256").update(x).digest("hex");
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
const id=(p,n)=>p.locator("#"+n),field=(p,n)=>id(p,"process-"+n),wait=(p,n)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
async function open(w=360,h=800,theme="light",route=true){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.message));if(route)await p.goto(base+"/lessons/timer-context-switch/");return[p,c];
}
async function geometry(p,tag,initial=false){
 const g=await p.evaluate(()=>{const r=e=>{const v=e.getBoundingClientRect();return{top:v.top,bottom:v.bottom,left:v.left,right:v.right}};const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{if(e.closest("[hidden]"))return [];const v=document.createRange();v.selectNodeContents(e);return [...v.getClientRects()].map(x=>({top:x.top,bottom:x.bottom,left:x.left,right:x.right}));});return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,run:r(document.querySelector("#run")),rows};});
 assert.equal(g.overflow,0);for(const r of [g.run,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));if(initial)assert.equal(g.scroll,0);
 console.log("GEOMETRY",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
const clear=async p=>{assert.equal(await field(p,"detail").isHidden(),true);assert.equal(await id(p,"chapter-live-step").isHidden(),true)};
const finish=async p=>{await id(p,"continue").click();await wait(p,"Finished");await clear(p)};
const edit=async(p,s)=>{await p.locator(".cm-content").fill(s);await clear(p)};
async function checkpoint(p,stage,regs,source,tag,geo=false,waitPID=null){
 await wait(p,"Paused");await p.waitForFunction(t=>document.querySelector("#process-status").textContent===t,stage+" — actual user checkpoint",{timeout:60000});
 assert.equal(await field(p,"registers").textContent(),"s0 "+regs[0]+" · s1 "+regs[1]);assert.equal(await field(p,"source-hash").textContent(),sha(source));assert.match(await field(p,"elf-hash").textContent(),/^[a-f0-9]{64}$/);
 const w=await field(p,"wait").textContent();let pid=null;
 if(stage==="Parent before wait"){const m=w.match(/Saved fork return s2 (\d+)/);assert.ok(m&&BigInt(m[1])>0n);pid=m[1];}
 if(stage==="Parent after wait"||stage==="Parent result"){const m=w.match(/^s2 (\d+) · s3 (\d+) · positive values match$/);assert.ok(m&&BigInt(m[1])>0n);assert.equal(m[1],m[2]);if(waitPID!==null)assert.equal(m[1],waitPID);pid=m[1];}
 if(stage==="Child after sleep")assert.equal(w,"Child own PID unavailable.");
 console.log("ACTUAL",tag,JSON.stringify({stage,pc:await field(p,"pc").textContent(),regs,wait:w,source:await field(p,"source-hash").textContent(),elf:await field(p,"elf-hash").textContent()}));if(geo)await geometry(p,tag);return pid;
}
async function debug(p,source,parent,child,tag,geo=false){
 await id(p,"debug").click();const pid=await checkpoint(p,"Parent before wait",parent,source,tag+"-parent-before",geo);
 await id(p,"continue").click();await checkpoint(p,"Child after sleep",child,source,tag+"-child",geo);
 await id(p,"continue").click();await checkpoint(p,"Parent after wait",parent,source,tag+"-parent-after",geo,pid);
 await id(p,"continue").click();await checkpoint(p,"Parent result",parent,source,tag+"-result",geo,pid);
 const rows=await field(p,"history").locator("li").allTextContents();assert.equal(rows.length,4);assert.match(rows[0],/^Parent before wait/);assert.match(rows[1],/^Child after sleep/);assert.match(rows[2],/^Parent after wait/);assert.match(rows[3],/^Parent result/);
 assert.match(await field(p,"history-note").textContent(),/not a kernel scheduling timeline/);console.log("HISTORY",tag,JSON.stringify(rows));
 return pid;
}
async function normal(p,source,parent,tag,geo=false){
 await id(p,"run").click();await checkpoint(p,"Parent result",parent,source,tag,geo);
 assert.match(await field(p,"history-note").textContent(),/No child checkpoint captured/);
 assert.equal(await field(p,"history").locator("li").count(),1);
}
const variant=(p0,p1,c0,c1,sleep)=>starter.replace("li s0,17","li s0,"+p0).replace("li s1,29","li s1,"+p1).replace("li s0,99","li s0,"+c0).replace("li s1,101","li s1,"+c1).replace("li a0,2\n    li a7,13","li a0,"+sleep+"\n    li a7,13");
try{
 const fresh=variant(7,11,13,19,3);
 if(!process.env.OFFLINE_ONLY){
 for(const theme of ["light","dark"]){
  const [p,c]=await open(360,800,theme);assert.equal(await id(p,"source").inputValue(),starter);
  const copy=p.locator("main .lesson-explanation").getByText(authored.before[0],{exact:true});assert.equal(await copy.count(),1);assert.equal(await copy.isVisible(),true);
  assert.match(await p.locator("main").textContent(),/Sleep\/wait completion alone does not establish timer preemption/);
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);await geometry(p,"initial-"+theme,true);
  await debug(p,starter,[17,29],[99,101],theme,true);
  await p.getByRole("link",{name:"Actual user checkpoint history",exact:true}).click();assert.equal(await field(p,"history-disclosure").getAttribute("open"),"");await finish(p);
  await p.evaluate(()=>scrollTo(0,0));await normal(p,starter,[17,29],"normal-"+theme,true);await finish(p);await c.close();
 }
 const [p,c]=await open(1440,1000);
 for(const [s,pr,ch,tag] of [[variant(-1,0,13,19,1),[-1,0],[13,19],"fresh-sleep1"],[fresh,[7,11],[13,19],"fresh-sleep3"]]){
  await edit(p,s);await debug(p,s,pr,ch,tag);
  if(tag==="fresh-sleep3"){
   const h=await field(p,"elf-hash").textContent();if(!await id(p,"download-elf").isVisible())await p.getByRole("button",{name:"Tools",exact:true}).click();
   const pending=p.waitForEvent("download");await id(p,"download-elf").click();assert.equal(sha(await readFile(await(await pending).path())),h);
   const sourcePending=p.waitForEvent("download");await id(p,"download").click();assert.equal(await readFile(await(await sourcePending).path(),"utf8"),s);
  }
  await finish(p);
 }
 await id(p,"debug").click();await checkpoint(p,"Parent before wait",[7,11],fresh,"before-stop");await id(p,"stop").click();await wait(p,"Stopped");await clear(p);
 await normal(p,fresh,[7,11],"before-edit");await edit(p,starter);await normal(p,starter,[17,29],"fresh-after-edit");await finish(p);await c.close();
 }
 const [o,oc]=await open(360,800,"dark",false);await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);await o.goto(base+"/lessons/timer-context-switch/");await edit(o,fresh);await debug(o,fresh,[7,11],[13,19],"offline",true);await finish(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("PROCESS_POSITIVE_PASS");
}finally{await browser.close();}
