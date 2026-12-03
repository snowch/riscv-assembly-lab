// Copyright © 2026 Christopher Snow
// Real current paused source observations, then separately supplied conceptual
// model inputs. No elapsed emulator duration is interpreted as hardware time.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {fillSource,openTools} from "./editor-helpers.js";
import {setTheme} from "./theme-control.js";
import {packagedRelease} from "./packaged-release.js";
const el=(p,id)=>p.locator("#"+id),badge=p=>el(p,"state-badge");
const reading=(p,r,key="signed")=>p.locator('[data-number-register="'+r+'"] [data-read="'+key+'"]');
const model=p=>el(p,"model-next");
const errors=new WeakMap();
test.beforeEach(({page})=>{const list=[];errors.set(page,list);page.on("pageerror",e=>list.push(e.message));});
test.afterEach(({page})=>expect(errors.get(page)).toEqual([]));
async function open(p,id){
 await p.goto("/lessons/"+id+"/");
 await expect(el(p,"source")).not.toHaveValue("");
 await expect(el(p,"debug")).toBeAttached();
 await expect(el(p,"performance-trace")).toBeVisible();
 await expect(el(p,"performance-use-trace")).toBeDisabled();
 await expect(p.locator(".performance-model").last()).toContainText("not measured CPU timing");
 await p.evaluate(()=>scrollTo(0,0));
 const g=await p.evaluate(()=>{
  const box=s=>document.querySelector(s).getBoundingClientRect(),editor=box("#source-editor"),bar=box(".build-toolbar");
  const primary=[...document.querySelectorAll(".build-toolbar button.primary")].find(b=>b.getClientRects().length);
  return {width:innerWidth,documentWidth:document.documentElement.clientWidth,overflow:document.documentElement.scrollWidth-innerWidth,height:innerHeight,gap:bar.top-editor.bottom,primaryBottom:primary.getBoundingClientRect().bottom};
 });
 expect(g.width).toBe(p.viewportSize().width);expect(g.documentWidth).toBe(g.width);expect(g.overflow).toBe(0);expect(g.gap).toBe(0);
 if(g.width===360)expect(g.primaryBottom,id).toBeLessThanOrEqual(g.height);
 console.log("VII_INITIAL",JSON.stringify({id,...g}));
 await p.screenshot({path:".artifacts/vii-"+id+"-initial-"+g.width+".png"});

}
async function waitPause(p){await expect(badge(p)).toHaveText("Paused",{timeout:60000});}
async function start(p,{pipeline=false}={}){
 if(pipeline){await openTools(p,"debugger");await el(p,"step").click();}
 else await el(p,"debug").click();
 await waitPause(p);
}
async function capture(p,count,ready=true){
 await start(p);
 for(let i=1;i<=count;i++){
  await el(p,"step").click();await waitPause(p);
  await expect(el(p,"performance-trace-count")).toHaveText(String(i));
 }
 if(ready){await expect(el(p,"performance-use-trace")).toBeEnabled();await expect(el(p,"performance-trace-status")).toContainText("Complete consecutive actual body trace");await expect(el(p,"performance-trace-source-hash")).toHaveText("Submitted source SHA-256: "+createHash("sha256").update(await el(p,"source").inputValue(),"utf8").digest("hex"));await expect(el(p,"performance-trace-build-hash")).toHaveText(/^Actual linked symbols\/instruction records SHA-256: [a-f0-9]{64}$/);}
 else await expect(el(p,"performance-use-trace")).toBeDisabled();
 const summary=p.locator("#chapter-live-step [data-live-step=destination]");
 if(await summary.count()){
  await expect(summary).toContainText("Actual result");
  if(p.viewportSize().width===360)await p.waitForFunction(()=>{const r=document.querySelector("#chapter-live-step [data-live-step=destination]").getBoundingClientRect(),a=document.querySelector("#step").getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&a.top>=0&&a.bottom<=innerHeight;});
  const name=p.url().split("/").filter(Boolean).at(-1),width=p.viewportSize().width;
  await p.screenshot({path:".artifacts/vii-"+name+"-actual-"+width+".png"});
 }
}
async function apply(p){await el(p,"performance-use-trace").click();await expect(el(p,"performance-trace-status")).toContainText("supplied explicitly");}
async function next(p,n=1){for(let i=0;i<n;i++)await model(p).click();}
async function finish(p){await el(p,"continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:45000});}
async function verifyNonmutation(p,action){
 const source=await el(p,"source").inputValue(),state=await p.evaluate(()=>window.riscvWorkbench?.readingSnapshot()),workers=p.workers().map(w=>w.url());
 await action();
 await expect(el(p,"source")).toHaveValue(source);expect(await p.evaluate(()=>window.riscvWorkbench?.readingSnapshot())).toEqual(state);expect(p.workers().map(w=>w.url())).toEqual(workers);
}
async function snapshot(p,name){
 const root=p.locator(".performance-model").last();
 const g=await p.evaluate(()=>{const box=s=>document.querySelector(s).getBoundingClientRect();const editor=box("#source-editor"),bar=box(".build-toolbar");return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,gap:bar.top-editor.bottom,actionY:bar.top,actionBottom:bar.bottom};});
 expect(g.overflow).toBe(0);expect(g.gap).toBe(0);
 await root.scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vii-"+name+"-"+g.width+".png"});
 console.log("VII_GEOMETRY",JSON.stringify({name,...g}));
 if(process.env.CHAPTER7_ACTUAL_MATRIX==="1"&&["hazard","estimate","stride"].includes(name)&&g.width===1440){
  for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
   await p.setViewportSize({width,height});await setTheme(p,theme);
   const actual=p.locator("#chapter-live-step [data-live-step=destination]");await actual.scrollIntoViewIfNeeded();
   await p.screenshot({path:`.artifacts/vii-${name}-${width}-${theme}-actual.png`});
   await root.scrollIntoViewIfNeeded();await p.screenshot({path:`.artifacts/vii-${name}-${width}-${theme}-model.png`});
   const dimensions=await p.evaluate(()=>({width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth}));
   expect(dimensions.width).toBe(width);expect(dimensions.overflow).toBe(0);console.log("VII_MATRIX",JSON.stringify({name,width,theme,...dimensions}));
  }
  await p.setViewportSize({width:1440,height:1000});
 }

}
async function modelPrerequisites(p,id,parts){
 const legend=el(p,id);
 await expect(legend).toBeVisible();
 for(const part of parts)await expect(legend).toContainText(part);
 expect(await legend.evaluate(node=>Boolean(node.compareDocumentPosition(document.getElementById("model-next"))&Node.DOCUMENT_POSITION_FOLLOWING))).toBeTruthy();
}
async function currentClockGeometry(p,theme){
 const g=await p.evaluate(()=>{
  const box=id=>{const r=document.getElementById(id).getBoundingClientRect();return {id,top:r.top,bottom:r.bottom,width:r.width};};
  return {viewport:[innerWidth,innerHeight],documentWidth:document.documentElement.clientWidth,overflow:document.documentElement.scrollWidth-innerWidth,boxes:["model-next","clock-cycles","clock-ns","clock-ipc","clock-gips"].map(box)};
 });
 console.log("VII_CLOCK_CURRENT",JSON.stringify({theme,...g}));
 expect(g.viewport).toEqual([p.viewportSize().width,p.viewportSize().height]);expect(g.documentWidth).toBe(g.viewport[0]);expect(g.overflow).toBe(0);
 for(const b of g.boxes){expect(b.width,b.id).toBeGreaterThan(0);expect(b.top,b.id).toBeGreaterThanOrEqual(0);expect(b.bottom,b.id).toBeLessThanOrEqual(g.viewport[1]);}
 await p.screenshot({path:".artifacts/vii-clock-prerequisite-current-"+g.viewport[0]+"-"+theme+".png"});
}
test("7.1 current actual count and assumed clock model, stale clearance and fresh inputs",async({page:p},info)=>{
 test.setTimeout(120000);if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p,"clock-latency-throughput");
 await modelPrerequisites(p,"clock-prerequisites",["CPI = cycles per instruction; IPC = instructions per cycle","GHz = billions of cycles/s; Ginst/s = billions of instructions/s","Latency is time for one operation; throughput is operations completed per unit time","Model cycles = count × CPI; ns = cycles/GHz"]);
 await setTheme(p,"light");await capture(p,4);await expect(reading(p,"t2")).toHaveText("13");
 await apply(p);await verifyNonmutation(p,()=>next(p));
 await expect(el(p,"clock-cycles")).toHaveText("8");await expect(el(p,"clock-ns")).toHaveText("8");await expect(el(p,"clock-ipc")).toHaveText("0.5");await expect(el(p,"clock-gips")).toHaveText("0.5");
 await currentClockGeometry(p,"light");
 if(info.project.name==="phone"){
  await setTheme(p,"dark");await verifyNonmutation(p,async()=>{await el(p,"model-reset").click();await next(p);});await expect(el(p,"clock-cycles")).toHaveText("8");
  await expect(el(p,"clock-ns")).toHaveText("8");await currentClockGeometry(p,"dark");
 }

 await el(p,"clock-cpi").fill("1.5");await el(p,"clock-ghz").fill("2");await next(p);await expect(el(p,"clock-ns")).toHaveText("3");
 const original=await el(p,"source").inputValue();await fillSource(p,original.replace("addi t2,t2,1","addi t2,t2,-2"));
 await expect(el(p,"performance-use-trace")).toBeDisabled();await expect(el(p,"clock-cycles")).toHaveText("—");await expect(el(p,"performance-model-source")).not.toContainText("supplied from current");
 await capture(p,4);await expect(reading(p,"t2")).toHaveText("10");await apply(p);await next(p);await snapshot(p,"clock");await finish(p);
 await el(p,"clock-count").fill("20");await next(p);await expect(el(p,"clock-cycles")).toHaveText("30");await expect(el(p,"clock-ns")).toHaveText("15");
 await el(p,"clock-count").fill("0");await next(p);await expect(el(p,"clock-ns")).toHaveText("0");await expect(el(p,"clock-ipc")).toHaveText("—");
 await el(p,"clock-cpi").fill("0");await expect(model(p)).toBeDisabled();
});

test("7.2 approved ideal pipeline is separate from actual four-step program",async({page:p},info)=>{
 test.setTimeout(120000);if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p,"five-stage-pipeline");await el(p,"run").click();await waitPause(p);
 for(const [reg,val] of [["t0",3],["t1",4],["t2",5],["t3",6]])await expect(reading(p,reg,"unsigned")).toHaveText(String(val));
 await expect(el(p,"performance-use-trace")).toBeDisabled();
 if(p.viewportSize().width===360)await p.waitForFunction(()=>[...document.querySelectorAll("#number-observation [data-read=unsigned]")].every(n=>{const r=n.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
 await verifyNonmutation(p,async()=>{await el(p,"pipeline-count").selectOption("3");await next(p,7);await expect(el(p,"pipeline-completed")).toHaveText("3");await el(p,"model-prev").click();await expect(el(p,"pipeline-completed")).toHaveText("2");});
 await finish(p);
 await start(p,{pipeline:true});
 for(let i=1;i<=4;i++){await el(p,"step").click();await waitPause(p);await expect(el(p,"performance-trace-count")).toHaveText(String(i));}
 await apply(p);await expect(el(p,"pipeline-count")).toHaveValue("4");await next(p,8);await expect(el(p,"pipeline-completed")).toHaveText("4");
 await snapshot(p,"pipeline");await finish(p);
});
test("7.3 actual linked load dependency and bytes, forwarding model and changed graph invalidation",async({page:p},info)=>{
 test.setTimeout(120000);if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p,"data-hazards-forwarding");await capture(p,3);
 await expect(reading(p,"t2")).toHaveText("7");await expect(reading(p,"t3")).toHaveText("12");await expect(reading(p,"t4")).toHaveText("17");
 await el(p,"performance-trace").getByText("Captured actual PC and instruction rows",{exact:true}).click();await expect(el(p,"performance-trace-rows").locator("li").first()).toContainText("observed bytes 07 00 00 00 00 00 00 00");
 await apply(p);
 await verifyNonmutation(p,async()=>{
  await expect(el(p,"hazard-total")).toHaveText("8");await expect(el(p,"hazard-stalls")).toHaveText("1");await next(p,3);
  await expect(el(p,"hazard-id")).toContainText("held");await expect(el(p,"hazard-dependency")).toContainText("t2");
  await next(p,5);await expect(el(p,"hazard-completed")).toHaveText("3");
  await el(p,"hazard-forwarding").selectOption("0");await expect(el(p,"hazard-total")).toHaveText("11");await expect(el(p,"hazard-stalls")).toHaveText("4");
 });
 await snapshot(p,"hazard");
 const original=await el(p,"source").inputValue();await fillSource(p,original.replace("add t3,t2,t1","add t3,t1,t1"));
 await expect(el(p,"performance-use-trace")).toBeDisabled();await expect(model(p)).toBeDisabled();await capture(p,3,false);
 await expect(reading(p,"t3")).toHaveText("10");await expect(el(p,"performance-trace-status")).toContainText("beyond the supported mapping");
 await el(p,"hazard-sequence").selectOption("independent");await expect(el(p,"hazard-total")).toHaveText("6");
 await el(p,"hazard-sequence").selectOption("ld");await expect(el(p,"hazard-total")).toHaveText("8");await finish(p);
});
test("7.4 real branch target and fallthrough supply static prediction penalties",async({page:p},info)=>{
 test.setTimeout(120000);if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p,"control-hazards-flush");await capture(p,9);await expect(reading(p,"t1")).toHaveText("3");
 await apply(p);await next(p);await expect(el(p,"control-actual")).toHaveText("T");await expect(el(p,"control-flush")).toContainText("Flush two conceptual");await expect(el(p,"control-if")).toHaveText("Flushed");await expect(el(p,"control-id")).toHaveText("Flushed");await expect(el(p,"control-ex")).toHaveText("T");
 await next(p,2);await expect(el(p,"control-actual")).toHaveText("N");await expect(el(p,"control-misses")).toHaveText("2");await expect(el(p,"control-penalty")).toHaveText("4");
 await el(p,"control-prediction").selectOption("T");await next(p,3);await expect(el(p,"control-misses")).toHaveText("1");await expect(el(p,"control-penalty")).toHaveText("2");await snapshot(p,"control");await finish(p);
 const original=await el(p,"source").inputValue();await fillSource(p,original.replace("li t0,3","li t0,4"));await capture(p,12);await expect(reading(p,"t1")).toHaveText("4");await apply(p);await el(p,"control-prediction").selectOption("N");await next(p,4);await expect(el(p,"control-penalty")).toHaveText("6");await finish(p);
});
test("7.9 actual sequential and strided load addresses before separate cache comparisons",async({page:p},info)=>{
 test.setTimeout(180000);if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p,"sequential-strided-arrays");const original=await el(p,"source").inputValue();
 for(const [stride,sum,misses16,misses32] of [[8,10,2,1],[16,16,4,2],[32,28,4,4]]){
  if(stride!==8)await fillSource(p,original.replace("li t4,8","li t4,"+stride));
  await capture(p,20);await expect(reading(p,"t2")).toHaveText(String(sum));await apply(p);
  await expect(el(p,"stride-offsets")).toContainText("offsets "+[0,stride,stride*2,stride*3].join(", "));
  await el(p,"stride-line").selectOption("16");await next(p,4);await expect(el(p,"stride-misses")).toHaveText(String(misses16));
  await el(p,"stride-line").selectOption("32");await next(p,4);await expect(el(p,"stride-misses")).toHaveText(String(misses32));
  if(stride===32)await snapshot(p,"stride");await finish(p);
 }
});
test("7.10 actual functional arithmetic and independent issue delay and rename",async({page:p},info)=>{
 test.setTimeout(120000);if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p,"superscalar-renaming-ooo");await expect(p.getByRole("table",{name:"Expected actual register readings"})).toHaveCount(1);await capture(p,4);
 for(const [reg,val] of [["t4",12],["t5",11],["t6",15],["a1",15]])await expect(reading(p,reg)).toHaveText(String(val));await apply(p);
 await expect(el(p,"issue-total")).toHaveText("5");await next(p,5);
 await el(p,"issue-mode").selectOption("ooo");await expect(el(p,"issue-total")).toHaveText("4");await next(p,3);await expect(el(p,"issue-current")).toHaveText("I3");
 await el(p,"issue-latency").selectOption("4");await expect(el(p,"issue-total")).toHaveText("5");
 await el(p,"issue-mode").selectOption("independent");await el(p,"issue-width").selectOption("2");await expect(el(p,"issue-total")).toHaveText("2");
 await p.getByText("Register rename mini-model (abstract labels)",{exact:true}).click();await el(p,"rename-next").click();await expect(el(p,"rename-reading")).toContainText("RAW reads Pnew1");
 await snapshot(p,"issue");await finish(p);
});
test("7.11 complete faulty and repaired source, genuine trace and additive model",async({page:p},info)=>{
 test.setTimeout(180000);if(info.project.name==="phone")await p.setViewportSize({width:360,height:800});
 await open(p,"integrated-performance-comparison");
 const rubric=el(p,"performance-self-check");
 await expect(rubric.getByRole("heading",{name:"Check your work"})).toBeVisible();
 const criteria=rubric.getByRole("listitem");await expect(criteria).toHaveCount(4);
 for(const [i,parts] of [["repaired ADD source","genuine current sum","20-step trace","four observed offsets","TTTN"],["predict and compare","fresh input values","model costs"],["ideal base","RAW penalties","branch penalty","serialized cache costs","ignore other hazards and overlap"],["same instruction count","different modeled costs","actual value unchanged","browser elapsed time is not hardware CPI"]].entries()){
  await expect(criteria.nth(i)).toBeVisible();for(const part of parts)await expect(criteria.nth(i)).toContainText(part);
 }
 await rubric.scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/vii-capstone-rubric-"+p.viewportSize().width+".png"});
 await expect(p.locator('[data-chapter-draft="reference"]')).toBeDisabled();
 await capture(p,20,false);await expect(reading(p,"t2")).toHaveText("-10");await expect(p.locator('[data-chapter-draft="reference"]')).toBeEnabled();
 const fault=await el(p,"source").inputValue(),repaired=fault.replace("sub t2,t2,t3","add t2,t2,t3");await fillSource(p,repaired);await capture(p,20);await expect(reading(p,"t2")).toHaveText("10");await apply(p);
 await verifyNonmutation(p,async()=>{await next(p,5);await expect(el(p,"estimate-base")).toHaveText("24");await expect(el(p,"estimate-raw")).toHaveText("4");await expect(el(p,"estimate-branch")).toHaveText("6");await expect(el(p,"estimate-cache")).toHaveText("10");await expect(el(p,"estimate-total")).toHaveText("44");});
 await el(p,"estimate-forwarding").selectOption("0");await next(p,5);await expect(el(p,"estimate-total")).toHaveText("56");
 await el(p,"estimate-line").selectOption("8");await next(p,5);await expect(el(p,"estimate-total")).toHaveText("66");await snapshot(p,"estimate");
 await finish(p);const pending=p.waitForEvent("download");await el(p,"download").click();expect(await readFile(await (await pending).path(),"utf8")).toBe(repaired);
 await p.locator('[data-chapter-draft="reference"]').click();await expect(el(p,"source")).toHaveValue(repaired);
 await p.locator('[data-chapter-draft="explore"]').first().click();await expect(el(p,"source")).toHaveValue(repaired);await expect(el(p,"performance-use-trace")).toBeDisabled();
});

test("VII saved immutable release offline edited actual trace and independent estimate",async({page:p,context},info)=>{
 test.skip(info.project.name!=="desktop","One exact saved offline release; both projects execute all ordinary VII tests.");
 test.setTimeout(240000);
 const pack=await packagedRelease(context),base=pack.base;
 try{
  await p.goto(base+"/lessons/sequential-strided-arrays/");await expect(el(p,"source")).not.toHaveValue("");
  const original=await el(p,"source").inputValue(),edited=original.replace("li t4,8","li t4,16");await fillSource(p,edited);
  await p.goto(base+"/");await el(p,"app-status-open").click();await el(p,"download-update").click();await expect(el(p,"version-status")).toContainText("Downloaded and ready",{timeout:110000});
  const m=JSON.parse(await readFile(".build/site/release.json","utf8"));
  await context.setOffline(true);await p.goto(base+"/lessons/sequential-strided-arrays/");
  expect(await p.locator('meta[name="gpu-release"]').getAttribute("content")).toBe(m.id);expect(await p.evaluate(()=>!!navigator.serviceWorker.controller)).toBeTruthy();
  await expect(el(p,"source")).toHaveValue(edited);await capture(p,20);await expect(reading(p,"t2")).toHaveText("16");await apply(p);await next(p,4);await expect(el(p,"stride-misses")).toHaveText("4");await snapshot(p,"offline");
  const pending=p.waitForEvent("download");await el(p,"download").click();expect(await readFile(await (await pending).path(),"utf8")).toBe(edited);
  await finish(p);
 }finally{await pack.close();}
});
