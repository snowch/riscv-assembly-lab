import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {chromium} from "@playwright/test";
const base="https://snowch.github.io/riscv-assembly-lab",root=new URL(".",import.meta.url).pathname;
const m=JSON.parse(execFileSync("curl",["-fsSL","--max-time","30",base+"/release.json"]));
assert.deepEqual([m.commit,m.id,m.files.length],["7124d05f191abb0fbfae51b5b0d02310d2ae0dfe","e6e15aaf5654619100186af1300fc8d7f8a881582e0d19c6fb2cb5dded5cef03",502]);
const b=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage"]}),errors=[];
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:"light"}]}]}}),p=await c.newPage();
p.on("pageerror",e=>errors.push(e.message));
const id=(p,k)=>p.locator("#"+k),shot=(p,tag)=>p.screenshot({path:root+tag+".png"}),wait=(p,s)=>p.waitForFunction(s=>document.querySelector("#state-badge")?.textContent===s,s,{timeout:60000});
async function theme(p,t){
 const action=id(p,"header-theme-toggle");await action.waitFor({state:"visible"});
 if((await action.getAttribute("aria-label"))!== "Switch to "+t+" theme"){await action.click();await p.waitForFunction(t=>document.querySelector("#header-theme-toggle").getAttribute("aria-label")==="Switch to "+t+" theme",t);}
 await action.click();await p.waitForFunction(t=>document.documentElement.dataset.theme===t,t);assert.equal(await id(p,"theme").inputValue(),t);
}
async function route(p,s){await p.goto(base+"/lessons/"+s+"/");await id(p,"app-status-open").waitFor({state:"visible"});await p.evaluate(()=>document.fonts.ready);}
async function status(p,state,label,tag){
 await p.waitForFunction(s=>document.querySelector("#code-runner-open .lab-header-badge")?.dataset.badge===s,state,{timeout:120000});
 const runner=id(p,"code-runner-open"),info={
  badge:await runner.locator(".lab-header-badge").getAttribute("data-badge"),
  name:await runner.getAttribute("aria-label"),
  announcement:await p.locator(".lab-header-status-announcement").textContent(),
  localState:(await id(p,"state-badge").count())?await id(p,"state-badge").textContent():null
 };
 assert.equal(info.name,"Code runner: "+label);assert.equal(info.announcement,"Code runner: "+label);assert.equal(await runner.locator("#runner-summary").isHidden(),true);
 console.log("RUNNER_STATE",tag,JSON.stringify(info));return info;
}
async function geometry(p,tag,{expectAction=false}={}){
 const layout=await p.locator("body > header").evaluate(header=>{
  const r=e=>e.getBoundingClientRect(),controls=[...header.querySelectorAll("nav button")].filter(e=>r(e).width),badges=[...header.querySelectorAll(".lab-header-badge")];
  const run=document.querySelector("#run");
  return {viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,height:r(header).height,documentOverflow:document.documentElement.scrollWidth-innerWidth,
   overflow:controls.some(e=>r(e).left<0||r(e).right>innerWidth),small:controls.some(e=>r(e).width<44||r(e).height<44),
   overlap:controls.some((e,i)=>controls.slice(i+1).some(other=>r(e).left<r(other).right&&r(e).right>r(other).left&&r(e).top<r(other).bottom&&r(e).bottom>r(other).top)),
   controls:controls.map(e=>({id:e.id,width:r(e).width,height:r(e).height,top:r(e).top,bottom:r(e).bottom,left:r(e).left,right:r(e).right})),
   badges:badges.map(e=>({width:r(e).width,height:r(e).height,right:r(e).right-r(e.parentElement).right,bottom:r(e).bottom-r(e.parentElement).bottom,hidden:e.getAttribute("aria-hidden"),focusable:e.tabIndex>=0,state:e.dataset.badge})),
   run:run?{top:r(run).top,bottom:r(run).bottom,left:r(run).left,right:r(run).right}:null};
 });
 assert.equal(layout.documentOverflow,0);assert.equal(layout.overflow,false);assert.equal(layout.small,false);assert.equal(layout.overlap,false);
 assert.ok(layout.badges.length>=1);for(const {state,...badge} of layout.badges)assert.deepEqual(badge,{width:15,height:15,right:5,bottom:3,hidden:"true",focusable:false});
 if(expectAction){assert.ok(layout.height<=113);assert.ok(layout.run.top>=0&&layout.run.bottom<=layout.viewport[1]);}
 console.log("HEADER_GEOMETRY",tag,JSON.stringify(layout));await shot(p,tag);return layout;
}
async function tools(p,tab){if((await id(p,"workspace-tools-toggle").getAttribute("aria-expanded"))!=="true")await id(p,"workspace-tools-toggle").click();await id(p,"tab-"+tab).click();}
async function breakpoint(p){
 const control=id(p,"chapter-breakpoint"),wasOpen=(await id(p,"workspace-tools-toggle").getAttribute("aria-expanded"))==="true";
 if(await control.evaluate(n=>Boolean(n.closest("#workspace-tools-dock")))){await tools(p,"debugger");await control.check();if(!wasOpen)await id(p,"workspace-tools-toggle").click();}
 else await control.check();
}
async function runResult(p){
 await breakpoint(p);
 const shell=await id(p,"workbench").getAttribute("data-reference-shell");
 if(shell==="result"&&await id(p,"run").isVisible())await id(p,"run").press("Enter");
 else{if(!await id(p,"debug").isVisible())await tools(p,"debugger");await id(p,"debug").press("Enter");}
 await wait(p,"Paused");
}
try{
 if(!process.env.LIFECYCLE_ONLY){
 await route(p,"program-structure");await status(p,"neutral","not initialised","initial");
 assert.equal(await id(p,"app-status-open").getAttribute("aria-label"),"App status and offline access");
 for(const [width,height] of [[320,800],[390,844],[768,1024],[1440,1000]]){
  await p.setViewportSize({width,height});for(const t of ["light","dark"]){await theme(p,t);await p.evaluate(()=>scrollTo(0,0));await geometry(p,"program-structure-"+width+"-"+t);}
 }
 // Previous narrow native composition finding: representative current built pipeline route.
 await p.setViewportSize({width:360,height:800});await route(p,"five-stage-pipeline");
 for(const t of ["light","dark"]){await theme(p,t);await p.evaluate(()=>scrollTo(0,0));await geometry(p,"pipeline-360-"+t,{expectAction:true});}
 }
 // Actual visible UI keyboard focus/close; no state injection.
 await p.setViewportSize({width:390,height:844});await route(p,"program-structure");await theme(p,"dark");
 const runner=id(p,"code-runner-open");await runner.focus();await p.keyboard.press("Enter");assert.equal(await id(p,"code-runner-dialog").isVisible(),true);await p.keyboard.press("Escape");assert.equal(await runner.evaluate(e=>e===document.activeElement),true);
 await runner.tap();await id(p,"code-runner-dialog").waitFor({state:"visible"});
 // Observe real transitions during normal user-initiated preparation.
 await p.evaluate(()=>{window.__statusSmoke=[];const b=document.querySelector("#code-runner-open .lab-header-badge"),opener=document.querySelector("#code-runner-open"),s=document.querySelector("#runner-summary"),loc=document.querySelector("#state-badge");const collect=()=>window.__statusSmoke.push({badge:document.querySelector("#code-runner-open .lab-header-badge").dataset.badge,label:opener.getAttribute("aria-label"),summary:s.textContent,local:loc?.textContent});collect();new MutationObserver(collect).observe(opener,{attributes:true,subtree:true,childList:true,characterData:true});});
 const height=(await p.locator("body > header").boundingBox()).height;
 await id(p,"code-runner-dialog").locator("[data-start]").click();await status(p,"ready","ready","explicit-prepare");await id(p,"runner-idle").selectOption("60");await id(p,"code-runner-dialog").locator("[data-close]").click();
 assert.equal((await p.locator("body > header").boundingBox()).height,height);await shot(p,"runner-ready");
 const starter=await id(p,"source").inputValue();assert.match(starter,/Hello, RISC-V!/);const edited=starter.replace("Hello, RISC-V!","Compact header smoke");
 await p.locator(".source-code-editor .cm-content").fill(edited);await tools(p,"output");await id(p,"run").click();await wait(p,"Finished");assert.match(await id(p,"console").textContent(),/Compact header smoke/);await status(p,"ready","ready","ordinary-finished");
 console.log("ACTUAL_LOCAL_OUTPUT",await id(p,"console").textContent());await shot(p,"ordinary-finished-ready");
 const transitions=await p.evaluate(()=>window.__statusSmoke);console.log("ACTUAL_PREP_AND_RUN_TRANSITIONS",JSON.stringify(transitions));assert.ok(transitions.some(x=>x.badge==="busy"));assert.ok(transitions.some(x=>x.badge==="ready"));
 await runner.click();await id(p,"code-runner-dialog").locator("[data-stop]").click();await status(p,"neutral","not initialised","free-memory");await id(p,"code-runner-dialog").locator("[data-close]").click();
 assert.equal((await p.locator("body > header").boundingBox()).height,height);assert.match(await id(p,"console").textContent(),/Compact header smoke/);await shot(p,"neutral-retained-result");
 // Verified saved availability must be based on actual completed download.
 await id(p,"app-status-open").tap();await id(p,"app-status-dialog").waitFor({state:"visible"});
 for(let i=1;i<=4;i++){await id(p,"download-update").click();await p.waitForFunction(()=>{const s=document.querySelector("#version-status")?.textContent??"";return s.includes("Downloaded and ready")||s.includes("Download paused");},null,{timeout:180000});const s=await id(p,"version-status").innerText();console.log("OFFLINE_INSTALL",i,s);if(s.includes("Downloaded and ready"))break;if(i===4)throw Error("Normal offline download remains paused");}
 await id(p,"app-status-close").tap();await p.waitForFunction(()=>document.querySelector("#app-status-open .lab-header-badge")?.dataset.badge==="saved");console.log("OFFLINE_SAVED_BADGE",await id(p,"app-status-open").getAttribute("aria-describedby"),await id(p,"app-status-open").locator(".lab-header-badge").getAttribute("data-badge"));await shot(p,"offline-saved");
 await c.setOffline(true);
 const plane=await c.newPage();plane.on("pageerror",e=>errors.push(e.message));
 await route(plane,"compare-same-bits");assert.equal(await plane.evaluate(()=>Boolean(navigator.serviceWorker.controller)),true);await runResult(plane);await status(plane,"busy","busy","offline-paused");
 assert.equal(await plane.locator('[data-number-register="t2"] [data-read="unsigned"]').textContent(),"1");console.log("ACTUAL_OFFLINE_PAUSED_REGISTER",await plane.locator('[data-number-register="t2"] [data-read="unsigned"]').textContent());await shot(plane,"offline-busy-paused");
 await id(plane,"continue").click();await wait(plane,"Finished");await status(plane,"ready","ready","offline-finished");await shot(plane,"offline-finished-ready");await plane.close();
 assert.deepEqual(errors,[]);console.log("PUBLIC_STATUS_SMOKE_PASS");
}finally{await b.close();}
