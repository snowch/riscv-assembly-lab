// Copyright © 2026 Christopher Snow
// Exact approved normal two-process learner activity through common UI.
import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {contextCases,contextLabels} from "./fp-context-learner-cases.js";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4660",out=process.env.ARTIFACTS;
const source=await readFile(new URL("../content/chapter-8/fp-process-context.s",import.meta.url),"utf8");
const fixtures=contextCases(source),browser=await chromium.launch({args:["--no-sandbox"]}),errors=[];
if(out)await mkdir(out,{recursive:true});
const route=base+"/lessons/hard-float-call/";
const pic=(p,n)=>out?p.screenshot({path:out+"/"+n+".png"}):Promise.resolve();
const text=(p,id)=>p.locator("#"+id).textContent();
async function create(width=1440,height=1000,theme="light"){
 const c=await browser.newContext({viewport:{width,height},isMobile:width===360,hasTouch:width===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}});
 const p=await c.newPage();p.on("pageerror",e=>errors.push(e.message));return [p,c];
}
async function open(p){
 await p.goto(route);await p.locator('[data-chapter-draft="context"]').filter({visible:true}).first().click();
 assert.equal(await p.locator("#source").inputValue(),source);
 assert.match(await p.locator("#run").textContent(),/first checkpoint/);
}
async function cleared(p){
 await p.waitForFunction(()=>document.querySelector("#fp-context-history").hidden&&document.querySelector("#fp-context-rows").children.length===0&&document.querySelector("#fp-result").hidden&&document.querySelector("#chapter-live-step").hidden);
}
const row=p=>p.locator("#fp-context-rows tr").last();
async function pause(p,label,index){
 await p.waitForFunction(({label,index})=>document.querySelector("#fp-status").textContent.includes("At actual "+label+",")&&!document.querySelector("#fp-result").hidden&&document.querySelector("#fp-context-rows").children.length===index+1,{label,index},{timeout:60000});
 assert.equal(await text(p,"state-badge"),"Paused");
}
async function geometry(p,action,w,h){
 const g=await p.evaluate(action=>{
  const box=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right});
  const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(n=>{const r=document.createRange();r.selectNodeContents(n);return [...r.getClientRects()].map(box)});
  return {w:innerWidth,scroll:document.documentElement.scrollWidth,h:innerHeight,action:box(document.getElementById(action).getBoundingClientRect()),rows};
 },action);
 assert.equal(g.w,w);assert.equal(g.scroll,w);assert.ok(g.action.top>=0&&g.action.bottom<=h,JSON.stringify(g));assert.ok(g.rows.length);
 for(const r of g.rows)assert.ok(r.top>=0&&r.bottom<=h&&r.left>=0&&r.right<=w,JSON.stringify(g));
 return g;
}
async function run(p,fixture,tag,{width=1440,height=1000,cancel=false}={}){
 const labels=contextLabels.slice(0,cancel?2:5),rows=[];
 for(const [i,label] of labels.entries()){
  await p.locator(i?"#continue":"#run").click();await pause(p,label,i);
  const actual=await text(p,"fp-result"),expected=(i===0||i===1||i===4)?fixture.parent:fixture.child;
  const csr=((expected[2]<<5)|expected[3]).toString(16).padStart(16,"0");
  assert.equal(actual,"f0 0x"+expected[0]+" · f2 0x"+expected[1]+" · fcsr 0x"+csr);
  const summary=await text(p,"chapter-live-step"),history=await row(p).textContent();
  assert.match(summary,new RegExp("frm "+expected[2]+" · fflags "+expected[3]));
  assert.match(history,new RegExp("0x"+expected[0]+".*0x"+expected[1]));
  const space=history.match(/Space ([A-Z]).*?(0x[0-9a-f]{16})0x[0-9a-f]{16}/);
  assert.ok(space,history);rows.push({space:space[1],rawSpace:space[2],history});
  if(i===1){const current=await p.locator("[data-live-step=destination]").textContent();assert.match(current,/PID not yet read/);assert.doesNotMatch(current,/PID slot [0-9]/);}
  if(i===4){assert.match(summary,/child [1-9][0-9]* · status 0/);}
  const g=await geometry(p,i?"continue":"run",width,height);
  console.log("CONTEXT",tag,label,actual,history,JSON.stringify(g));await pic(p,tag+"-"+label);
 }
 if(cancel){await p.locator("#stop").click();await cleared(p);return;}
 assert.deepEqual(rows.map(r=>r.space),["A","B","B","B","A"]);
 assert.notEqual(rows[0].rawSpace,rows[1].rawSpace);assert.equal(rows[0].rawSpace,rows[4].rawSpace);assert.equal(rows[1].rawSpace,rows[2].rawSpace);assert.equal(rows[1].rawSpace,rows[3].rawSpace);
 await p.locator("#continue").click();await p.waitForFunction(()=>document.querySelector("#state-badge").textContent==="Finished"&&document.querySelector("#fp-result").hidden,null,{timeout:60000});
 assert.equal(await p.locator("#fp-context-rows tr").count(),5);assert.match(await text(p,"chapter-live-step"),/Run ended · no live reading/);
 assert.equal(await p.locator("#fp-context-history").evaluate(e=>e.open),true);await pic(p,tag+"-historical");
}
try{
 let [p,c]=await create();await open(p);
 for(const [i,fixture] of fixtures.entries()){
  if(i){await p.locator(".cm-content").fill(fixture.source);await cleared(p);}
  await run(p,fixture,fixture.name);
 }
 // Ordinary source reset restores exact source, then cancel and recover.
 await p.locator("#restore").click();await cleared(p);assert.equal(await p.locator("#source").inputValue(),source);
 await run(p,fixtures[0],"cancelled",{cancel:true});
 await p.locator(".cm-content").fill(source.replace("fmv.d.x f0,t0","fmv.d.x f32,t0"));await p.locator("#run").click();
 await p.waitForFunction(()=>document.querySelector("#state-badge").textContent==="Error",null,{timeout:60000});await cleared(p);
 assert.match(await text(p,"diagnostic-lines"),/illegal operands|invalid/i);
 await p.locator("#restore").click();assert.equal(await p.locator("#source").inputValue(),fixtures[2].source);
 await p.locator(".cm-content").fill(source);await cleared(p);
 await run(p,fixtures[0],"recovered");
 // Complete unchanged source/archive through the established project tools.
 const d=p.waitForEvent("download");await p.locator("#download").click();const archive=await d;
 const path=await archive.path(),bytes=await readFile(path);assert.equal(bytes.subarray(0,2).toString(),"PK");
 const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.context);
 const parsed=await readProjectArchive(new Blob([bytes]),selected);
 assert.equal(parsed.files["context.s"],source);assert.equal(parsed.files["user.ld"],selected.files.find(f=>f.name==="user.ld").source);
 await p.locator("#project-import-input").setInputFiles(path);
 await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"),null,{timeout:20000});
 assert.equal(await p.locator("#source").inputValue(),source);await cleared(p);await c.close();
 for(const [width,height] of [[360,800],[768,1000],[1024,1000],[1440,1000]])for(const theme of ["light","dark"]){
  [p,c]=await create(width,height,theme);await open(p);
  await run(p,fixtures[0],"viewport-"+width+"-"+theme,{width,height});await c.close();
 }
 [p,c]=await create(360,800,"dark");await p.goto(base+"/");await p.locator("#app-status-open").click();await p.locator("#download-update").click();
 await p.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await c.setOffline(true);
 await open(p);await run(p,fixtures[0],"offline",{width:360,height:800});await c.close();
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
