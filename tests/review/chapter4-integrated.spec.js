// Copyright © 2026 Christopher Snow
// B independent acceptance, integrated by A; run with playwright.chapter4-review.config.js.
// Run only after A integrates the chapter routes. No 4.4 execution claim.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource,openTools} from "../browser/editor-helpers.js";
import {startChapterActivity} from "../browser/chapter2-actions.js";
import {setTheme} from "../browser/theme-control.js";
const root=new URL("../../content/chapter-4/",import.meta.url);
const source=(id)=>readFile(new URL(id+".s",root),"utf8");
const l=(p,id)=>p.locator("#"+id);
const hex=v=>"0x"+BigInt.asUintN(64,BigInt(v)).toString(16).padStart(16,"0");
const paused=async p=>expect(l(p,"state-badge")).toHaveText("Paused",{timeout:45000});
const reg=(p,r,k="hex")=>p.locator(`[data-memory-register="${r}"] [data-read="${k}"]`);
async function regs(p,values){for(const [r,v] of Object.entries(values))await expect(reg(p,r)).toHaveText(hex(v));}
async function step(p){await l(p,"step").press("Enter");await paused(p);}
async function begin(p){await startChapterActivity(p);await paused(p);}
async function result(p){await expect(l(p,"chapter4-status")).toContainText("inspect_result");}
async function finish(p){await l(p,"continue").press("Enter");await expect(l(p,"state-badge")).toHaveText("Finished",{timeout:45000});await expect(l(p,"chapter-live-step")).toBeHidden();}
async function go(p,id,info){await p.setViewportSize(info.project.name==="phone"?{width:360,height:800}:{width:768,height:1024});await p.goto("/lessons/"+id+"/");await expect(l(p,"workspace-tools-toggle")).toBeVisible();await expect(l(p,"source")).toHaveValue(await source(id));}
async function resultRun(p){await expect(l(p,"run")).toHaveText("Run to result");await l(p,"run").press("Enter");await paused(p);await result(p);}
async function capture(p,info,name){
 if(info.project.name!=="desktop")return;
 for(const width of [360,768,1024,1440])for(const theme of ["light","dark"]){
  await p.setViewportSize({width,height:width===360?800:1000});await setTheme(p,theme);
  const geometry=await p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect();return {sourceGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth};});
  expect(Math.abs(geometry.sourceGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
  if(await l(p,"state-badge").textContent()==="Paused"){await expect(l(p,"chapter-live-step")).toBeVisible();expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);await l(p,"continue").scrollIntoViewIfNeeded();await expect(l(p,"chapter-live-step")).toBeInViewport();}
  console.log("IV_GEOMETRY",JSON.stringify({name,width,theme,...geometry}));
  await p.screenshot({path:`.artifacts/chapter4-${name}-${width}-${theme}.png`});
 }
}
async function observedMemory(p,symbol,offset,bytes){
 const block=l(p,"chapter4-memory").locator(`[data-memory-symbol="${symbol}"]`);
 const values=bytes.split(" ");
 for(const [i,value] of values.entries())await expect(block.locator(`[data-byte-offset="${offset+i}"] .ldst-byte-value`)).toHaveText(value);
}
async function exportExact(p,program){const dl=p.waitForEvent("download");await p.getByRole("button",{name:"Download code",exact:true}).click();expect(await readFile(await (await dl).path(),"utf8")).toBe(program);}
test("4.1 actual addresses vs values, equal values, alias repair",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"addresses-and-values",info);
 const starter=await source("addresses-and-values");await begin(p);
 const a=BigInt(await reg(p,"t0").textContent()),b=BigInt(await reg(p,"t1").textContent());expect(b-a).toBe(8n);await regs(p,{t4:8});
 await step(p);await regs(p,{t0:a,t1:b,t2:42,t4:8});
 await step(p);await result(p);await regs(p,{t0:a,t1:b,t2:42,t3:-7,t4:8});await capture(p,info,"4-1");await finish(p);
 await fillSource(p,starter.replace(".dword -7",".dword 42"));await begin(p);await step(p);await step(p);await regs(p,{t2:42,t3:42,t4:8});await finish(p);
 await fillSource(p,starter.replace("la t1, second","la t1, first"));await begin(p);await step(p);await step(p);await regs(p,{t2:42,t3:42,t4:0});await finish(p);
});
test("4.3 actual load width/sign and store bytes through consecutive steps",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"memory-widths-and-endian",info);await begin(p);
 for(const [r,v] of [["t1",-128],["t2",128],["t3",-32767],["t4",32769],["t5",-2130739073],["t6",2164228223],["s1","0x80ff807f8001ff80"]]){await step(p);await regs(p,{[r]:v});}
 for(const [offset,bytes] of [[8,"ef 77 66 55 44 33 22 11"],[8,"ef 77 ef cd 44 33 22 11"],[8,"ef 77 ef cd ef cd ab 89"],[16,"ef cd ab 89 67 45 23 01"]]){
   await step(p);await observedMemory(p,offset===8?"scratch":"whole",0,bytes);
 }
 for(let i=0;i<3;i++)await step(p);await result(p);
 await regs(p,{s2:"0x89abcdefcdef77ef",s3:"0x0123456789abcdef",s4:"0x0badc0de55aa33cc"});
 await capture(p,info,"4-3");await finish(p);
});
test("4.5 bounded primary array and independent complete-source exclusive counter",async({page:p},info)=>{
 test.setTimeout(220000);await go(p,"array-indexing",info);const primary=await source("array-indexing");
 await resultRun(p);await regs(p,{t2:5,t4:21,t5:-3,t6:12});await capture(p,info,"4-5-array");await finish(p);
 const edited=primary.replace("7,-3,12,0,5","7,-3,-12,0,5");await fillSource(p,edited);await resultRun(p);await regs(p,{t2:5,t4:-3,t5:-12,t6:7});await finish(p);
 const empty=primary.replace("count: .dword 5","count: .dword 0");
 await fillSource(p,empty);await resultRun(p);await regs(p,{t1:0,t2:0,t4:0});
 await expect(reg(p,"t5")).toHaveText("—");await expect(reg(p,"t6")).toHaveText("—");
 await expect(l(p,"chapter4-meaning")).toContainText("no minimum or maximum");await finish(p);
 await fillSource(p,edited);
 await p.locator('[data-chapter-draft="exclusive-count"]').click();
 const starter=await source("followup-objectives/exclusive-count");await expect(l(p,"source")).toHaveValue(starter);
 await expect(l(p,"chapter-active-task")).toContainText("The limit itself is not included.");
 for(const [n,c,total,bad] of [[0,0,0,false],[0,1,0,true],[0,0,0,false],[5,5,10,false],[5,6,15,true],[5,5,10,false],[1,1,0,false],[8,8,28,false]]){
  const program=starter.replace("li t0,5","li t0,"+n).replace("bgeu t1,t0,inspect_result",bad?"bgtu t1,t0,inspect_result":"bgeu t1,t0,inspect_result");
  await fillSource(p,program);await l(p,"run").press("Enter");await paused(p);
  await expect(l(p,"objective-followup-status")).toContainText("Paused at inspect_result");
  await expect(p.locator('[data-live-step="destination"]')).toContainText("t1 = "+hex(c));
  await expect(p.locator('[data-live-step="destination"]')).toContainText("t2 = "+hex(total));
  await expect(p.locator('[data-objective-register="t0"]')).toContainText(hex(n));
  if(n===5&&bad)await capture(p,info,"4-5-count-wrong");
  await finish(p);
 }
 await exportExact(p,starter.replace("li t0,5","li t0,8"));
 await p.locator('[data-chapter-draft="explore"]').first().click();await expect(l(p,"source")).toHaveValue(edited);
 await p.locator('[data-chapter-draft="exclusive-count"]').click();await expect(l(p,"source")).toHaveValue(starter.replace("li t0,5","li t0,8"));
});
test("4.6 actual reversed array and unchanged guards",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"pointer-reversal",info);await resultRun(p);await regs(p,{t6:2});
 // Read the actual linked symbols, independent of moved runtime pointers.
 for(const [symbol,off,bytes] of [["guard_left",0,"34 12 00 00 00 00 00 00"],["array",0,"05 00 00 00 00 00 00 00"],["array",8,"04 00 00 00 00 00 00 00"],["array",16,"03 00 00 00 00 00 00 00"],["array",24,"02 00 00 00 00 00 00 00"],["array",32,"01 00 00 00 00 00 00 00"],["guard_right",0,"78 56 00 00 00 00 00 00"]])await observedMemory(p,symbol,off,bytes);
 await capture(p,info,"4-6");await finish(p);
});
test("4.7 actual bounded string and capacity failure leaves all bytes untouched",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"bounded-strings",info);const starter=await source("bounded-strings");
 await resultRun(p);await regs(p,{t4:2,t6:0});await observedMemory(p,"dest",0,"48 69 00 aa aa aa aa aa");await observedMemory(p,"guard",0,"cc");await capture(p,info,"4-7");await finish(p);
 await fillSource(p,starter.replace("li t3,8","li t3,2"));await resultRun(p);await regs(p,{t4:2,t6:2});await observedMemory(p,"dest",0,"aa aa aa aa aa aa aa aa");await observedMemory(p,"guard",0,"cc");await finish(p);
 await fillSource(p,starter.replace("72,105,0,81","72,105,88,81"));await resultRun(p);await regs(p,{t4:8,t6:1});
 await expect(l(p,"chapter4-meaning")).toContainText("number scanned, not a string length");
 await observedMemory(p,"dest",0,"aa aa aa aa aa aa aa aa");await observedMemory(p,"guard",0,"cc");await finish(p);
});
test("4.8 linked selected record actual tag/reading/total and unchanged surrounding bytes",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"record-layout",info);const starter=await source("record-layout");
 await resultRun(p);const a=BigInt(await reg(p,"t0").textContent());await regs(p,{t2:a+16n,t3:2,t4:42,t5:210});
 for(const [off,bytes] of [[0,"01 00 00 00 f9 ff ff ff"],[8,"64 00 00 00 00 00 00 00"],[16,"02 00 00 00 2a 00 00 00"],[24,"d2 00 00 00 00 00 00 00"],[32,"03 00 00 00 ff ff ff ff"],[40,"2c 01 00 00 00 00 00 00"]])await observedMemory(p,"records",off,bytes);
 await capture(p,info,"4-8");await finish(p);
 await fillSource(p,starter.replace("li t1,1","li t1,2"));await resultRun(p);await regs(p,{t3:3,t4:-1,t5:310});await observedMemory(p,"records",40,"36 01 00 00 00 00 00 00");await finish(p);
});
test("4.9 supplied TODOs do not fabricate success; complete deliberate solution runs actual caller",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"array-string-library",info);const reference=p.locator('[data-chapter-draft="reference"]');await expect(reference).toBeDisabled();await resultRun(p);await regs(p,{s1:0,s2:1,s3:0});await finish(p);
 // Exercise the explicit, author-supplied complete solution as actual edited source.
 const solution=await source("array-string-library-reference");await expect(reference).toBeEnabled();await reference.click();await expect(l(p,"source")).toHaveValue(solution);await resultRun(p);await regs(p,{s1:11,s2:0,s3:2});
 // Read the actual observed destination and guard via their linked symbols.
 await observedMemory(p,"dst",0,"41 42 00 aa");await observedMemory(p,"guard",0,"cc");await capture(p,info,"4-9");await finish(p);await exportExact(p,solution);
});

// Actual consecutive branch probes rather than reconstructing a path from the counter.
test("4.5 exclusive and inclusive bound actual branch path",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"array-indexing",info);await p.locator('[data-chapter-draft="exclusive-count"]').click();
 const starter=await source("followup-objectives/exclusive-count"),trace=l(p,"objective-branch-trace");
 for(const [n,bad,expectedBodies,sum] of [[0,false,0,0],[0,true,1,0],[5,false,5,10],[5,true,6,15]]){
  const program=starter.replace("li t0,5","li t0,"+n).replace("bgeu t1,t0,inspect_result",bad?"bgtu t1,t0,inspect_result":"bgeu t1,t0,inspect_result");
  await fillSource(p,program);await expect(trace).toBeHidden();
  const line=program.split("\n").findIndex(s=>/^\s*(bgeu|bgtu)\s/.test(s))+1;
  const gutter=p.locator(`[data-breakpoint-line="${line}"]`);if(await gutter.getAttribute("aria-pressed")!=="true")await gutter.click();
  await openTools(p,"debugger");await p.getByRole("button",{name:"Start debugging",exact:true}).click();await paused(p);
  if(await l(p,"workspace-tools-toggle").getAttribute("aria-expanded")==="true")await l(p,"workspace-tools-toggle").click();
  for(let i=0;i<=expectedBodies;i++){
   const match=(await trace.textContent()).match(/Before (BGEU|BLTU): Linked target (0x[0-9a-f]+) · fall-through (0x[0-9a-f]+)$/);
   // GNU may lower the pseudo bgtu to BLTU with reversed operands.
   expect(match).not.toBeNull();
   const stop=i===expectedBodies,pc=stop?match[2]:match[3];await step(p);
   await expect(trace).toContainText("actual next PC "+pc+" · "+(stop?"taken":"fall-through"));
   if(!stop){for(let k=0;k<3;k++)await step(p);}
  }
  await expect(l(p,"objective-followup-status")).toContainText("Paused at inspect_result");
  const readings=p.locator('[data-live-step="destination"]');await expect(readings).toContainText("t1 = "+hex(expectedBodies));await expect(readings).toContainText("t2 = "+hex(sum));
  const observed=await trace.textContent();expect((observed.match(/actual next PC [^·]+ · fall-through/g)||[]).length).toBe(expectedBodies);expect((observed.match(/actual next PC [^·]+ · taken/g)||[]).length).toBe(1);
  console.log("IV_EXCLUSIVE_BRANCH",JSON.stringify({n,bad,expectedBodies,sum,actualTrace:observed}));await finish(p);await expect(trace).toBeHidden();
 }
});

// Fresh direct navigation at each viewport/theme; no post-action scrolling.
test("Chapter IV representative immediate actual action viewport matrix",async({page:p},info)=>{
  test.skip(info.project.name!=="desktop","matrix uses explicit viewport dimensions");
  test.setTimeout(240000);
  for(const id of ["addresses-and-values","pointer-reversal"])for(const width of [360,768,1024,1440])for(const theme of ["light","dark"]){
    await p.setViewportSize({width,height:width===360?800:1000});
    await p.goto("/lessons/"+id+"/");await setTheme(p,theme);
    await expect(l(p,"workspace-tools-toggle")).toBeVisible();
    const action=l(p,id==="addresses-and-values"?"debug":"run");
    await action.scrollIntoViewIfNeeded();await action.press("Enter");await paused(p);
    const target=p.locator(id==="addresses-and-values"?'[data-live-step="inputs"]':'[data-live-step="destination"]');
    await expect(target).toBeInViewport({ratio:1});
    const g=await p.evaluate(()=>{
      const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect(),d=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();
      return {sourceGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth,actionTop:a.top,actionBottom:a.bottom,resultTop:r.top,resultBottom:r.bottom,destinationBottom:d.bottom,editorVisible:Math.min(e.bottom,innerHeight)-Math.max(e.top,0),height:innerHeight};
    });
    expect(Math.abs(g.sourceGap)).toBeLessThanOrEqual(16);expect(Math.abs(g.feedbackGap)).toBeLessThanOrEqual(16);expect(g.overflow).toBe(0);expect(g.editorVisible).toBeGreaterThanOrEqual(60);
    expect(g.actionTop).toBeGreaterThanOrEqual(0);expect(g.actionBottom).toBeLessThanOrEqual(g.height);expect(g.resultTop).toBeGreaterThanOrEqual(0);
    await expect(l(p,"chapter-live-step")).toBeInViewport();
    if(id==="pointer-reversal"){await result(p);await expect(p.locator('[data-live-step="destination"]')).toContainText("5, 4, 3, 2, 1");expect(g.destinationBottom).toBeLessThanOrEqual(g.height);}
    else{await regs(p,{t4:8});await expect(l(p,"chapter4-access")).toContainText("LD address");await expect(target).toContainText("t0 = ");await expect(target).toContainText("t1 = ");await expect(target).toContainText("t4 = 8");}
    console.log("IV_DIRECT",JSON.stringify({id,width,theme,...g}));
    await p.screenshot({path:`.artifacts/chapter4-direct-${id}-${width}-${theme}.png`});
    if(id==="addresses-and-values"){await step(p);await step(p);await result(p);}
    await finish(p);
  }
});

test("Chapter IV one saved release navigates and executes current complete source offline",async({page:p,context},info)=>{
  test.skip(info.project.name!=="desktop","one saved release suffices");
  test.setTimeout(180000);
  await p.goto("/");
  await l(p,"app-status-open").click();await l(p,"download-update").click();
  await expect(l(p,"version-status")).toContainText("Downloaded and ready",{timeout:110000});
  await context.setOffline(true);
  try {
    await go(p,"record-layout",info);
    const edited=(await source("record-layout")).replace("li t1,1","li t1,2");
    await fillSource(p,edited);await resultRun(p);await regs(p,{t3:3,t4:-1,t5:310});
    await observedMemory(p,"records",40,"36 01 00 00 00 00 00 00");await finish(p);await exportExact(p,edited);
    await p.reload();await expect(l(p,"source")).toHaveValue(edited);
    await resultRun(p);await regs(p,{t4:-1,t5:310});await finish(p);
    console.log("IV_OFFLINE",edited.length);
  } finally { await context.setOffline(false); }
});
