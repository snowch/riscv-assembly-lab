// Copyright © 2026 Christopher Snow
// Canonical IV acceptance; 4.4 covers only approved normal data and guarded repair.
// The inaccessible-page experiment is required in XI, not executed here.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {packagedRelease} from "./packaged-release.js";
import {fillSource,openTools} from "./editor-helpers.js";
import {startChapterActivity} from "./chapter2-actions.js";
import {setTheme} from "./theme-control.js";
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
async function go(p,id,info,base=""){await p.setViewportSize(info.project.name==="phone"?{width:360,height:800}:{width:768,height:1024});await p.goto(base+"/lessons/"+id+"/");await expect(l(p,"workspace-tools-toggle")).toBeVisible();await expect(l(p,"source")).toHaveValue(await source(id));}
async function resultRun(p){await expect(l(p,"run")).toHaveText("Run to result");await l(p,"run").press("Enter");await paused(p);await result(p);}
async function capture(p,info,name){
 if(info.project.name!=="desktop")return;
 for(const width of [360,768,1024,1440])for(const theme of ["light","dark"]){
  await p.setViewportSize({width,height:width===360?800:1000});await setTheme(p,theme);
  const geometry=await p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect();return {sourceGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth};});
  expect(Math.abs(geometry.sourceGap)).toBeLessThanOrEqual(16);expect(geometry.overflow).toBeLessThanOrEqual(0);
  if(await l(p,"state-badge").textContent()==="Paused"){await expect(l(p,"chapter-live-step")).toBeVisible();expect(Math.abs(geometry.feedbackGap)).toBeLessThanOrEqual(16);// This is a resized screenshot, not the immediate action geometry test.
    // Frame the adjacent result and action together rather than scrolling only
    // the button into a corner of the new viewport.
    await p.evaluate(()=>{
      const a=document.querySelector(".build-toolbar").getBoundingClientRect();
      const r=document.querySelector("#chapter-live-step").getBoundingClientRect();
      const top=Math.min(a.top,r.top)+scrollY,bottom=Math.max(a.bottom,r.bottom)+scrollY;
      window.scrollTo(0,Math.max(0,top-Math.max(0,(innerHeight-(bottom-top))/2)));
    });
    await expect(l(p,"continue")).toBeInViewport();
    await expect(l(p,"chapter-live-step")).toBeInViewport();}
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
test("4.6 shortened linked array observes exactly four values and separate unchanged guards",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"pointer-reversal",info);
 const edited=(await source("pointer-reversal")).replace("array: .dword 1,2,3,4,5","array: .dword 1,2,3,4").replace("count: .dword 5","count: .dword 4");
 await fillSource(p,edited);await resultRun(p);await regs(p,{t6:2});
 const summary=p.locator('[data-live-step="destination"]');
 await expect(summary).toContainText("array linked window = [4, 3, 2, 1]");
 await expect(summary).not.toContainText("22136");
 const array=l(p,"chapter4-memory").locator('[data-memory-symbol="array"]');
 await expect(array).toContainText("32 byte(s)");
 await expect(array).toContainText("object size not declared");
 await expect(array.locator("[data-byte-offset]")).toHaveCount(32);
 await observedMemory(p,"guard_left",0,"34 12 00 00 00 00 00 00");
 await observedMemory(p,"array",0,"04 00 00 00 00 00 00 00");
 await observedMemory(p,"array",8,"03 00 00 00 00 00 00 00");
 await observedMemory(p,"array",16,"02 00 00 00 00 00 00 00");
 await observedMemory(p,"array",24,"01 00 00 00 00 00 00 00");
 await observedMemory(p,"guard_right",0,"78 56 00 00 00 00 00 00");
 await observedMemory(p,"count",0,"04 00 00 00 00 00 00 00");
 await capture(p,info,"4-6-shortening");await finish(p);await exportExact(p,edited);
 console.log("IV_SHORTENED_ARRAY",info.project.name,edited.length);
});
test("4.7 actual bounded string and capacity failure leaves all bytes untouched",async({page:p},info)=>{
 test.setTimeout(180000);await go(p,"bounded-strings",info);const starter=await source("bounded-strings");
 await resultRun(p);await regs(p,{t4:2,t6:0});await observedMemory(p,"dest",0,"48 69 00 aa aa aa aa aa");await observedMemory(p,"guard",0,"cc");await capture(p,info,"4-7");await finish(p);
 await fillSource(p,starter.replace("li t3,8","li t3,2"));await resultRun(p);await regs(p,{t4:2,t6:2});await observedMemory(p,"dest",0,"aa aa aa aa aa aa aa aa");await observedMemory(p,"guard",0,"cc");await finish(p);
 await fillSource(p,starter.replace("72,105,0,81","72,105,88,81"));await resultRun(p);await regs(p,{t4:8,t6:1});
 await expect(l(p,"chapter4-meaning")).toContainText("number scanned, not a string length");
 await observedMemory(p,"dest",0,"aa aa aa aa aa aa aa aa");await observedMemory(p,"guard",0,"cc");await finish(p);
 await fillSource(p,starter.replace("72,105,0,81,82,83,84,85","195,169,0,4,5,6,7,8").replace("li t3,8","li t3,3"));
 await resultRun(p);await regs(p,{t4:2,t6:0});await observedMemory(p,"dest",0,"c3 a9 00 aa aa aa aa aa");await observedMemory(p,"guard",0,"cc");await finish(p);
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
  const pack=await packagedRelease(context);
  const base=pack.base;
  try {
  await p.goto(base+"/");
  await l(p,"app-status-open").click();await l(p,"download-update").click();
  await expect(l(p,"version-status")).toContainText("Downloaded and ready",{timeout:110000});
  await context.setOffline(true);
    await go(p,"record-layout",info,base);
    const edited=(await source("record-layout")).replace("li t1,1","li t1,2");
    await fillSource(p,edited);await resultRun(p);await regs(p,{t3:3,t4:-1,t5:310});
    await observedMemory(p,"records",40,"36 01 00 00 00 00 00 00");await finish(p);await exportExact(p,edited);
    await p.reload();await expect(l(p,"source")).toHaveValue(edited);
    await resultRun(p);await regs(p,{t4:-1,t5:310});await finish(p);
    console.log("IV_OFFLINE",edited.length);
  } finally { await pack.close(); }
});

test("4.4 actual in-object baseline and selected-target positive steps",async({page:p},info)=>{
  test.setTimeout(180000);await go(p,"alignment-and-target-behavior",info);
  const starter=await source("alignment-and-target-behavior");
  for(const [offset,expected] of [[8,"0x100f0e0d0c0b0a09"],[0,"0x0807060504030201"],[16,"0x1817161514131211"]]){
    await fillSource(p,starter.replace("li t1, 8","li t1, "+offset));await resultRun(p);await regs(p,{t1:offset,t2:expected,t3:0});
    await expect(l(p,"chapter4-meaning")).toContainText("alignment remainder");
    await observedMemory(p,"bytes",0,"01 02 03 04 05 06 07 08 09 0a 0b 0c 0d 0e 0f 10 11 12 13 14 15 16 17 18");await finish(p);
  }
  await p.locator('[data-chapter-draft="target"]').click();
  const target=await source("alignment-and-target-behavior-target");await expect(l(p,"source")).toHaveValue(target);
  await expect(p.locator('[data-chapter-draft="guard"]')).toHaveCount(0);
  for(const [offset,expected] of [[1,"0x0908070605040302"],[4,"0x0c0b0a0908070605"],[7,"0x0f0e0d0c0b0a0908"],[8,"0x100f0e0d0c0b0a09"]]){
    await fillSource(p,target.replace("li t1, 8","li t1, "+offset));await begin(p);
    await regs(p,{t1:offset,t2:-1,t3:offset%8});
    await expect(l(p,"chapter4-access")).toContainText("LD address");
    await step(p);await result(p);await regs(p,{t1:offset,t2:expected,t3:offset%8});
    await expect(l(p,"chapter4-last")).toContainText("Actual LD");
    if(offset===4){await expect(p.locator('[data-live-step="destination"]')).toBeInViewport({ratio:1});await p.screenshot({path:".artifacts/chapter4-4-4-target-action.png"});}
    await finish(p);
  }
});

test("4.4 independent repaired bounds and mask observed guard-to-result path",async({page:p},info)=>{
  test.setTimeout(180000);await go(p,"alignment-and-target-behavior",info);
  await p.locator('[data-chapter-draft="exercise"]').click();
  const starter=await source("alignment-and-target-behavior-exercise");await expect(l(p,"source")).toHaveValue(starter);
  // Stop the unrepaired draft before any load. Observe the real mask result.
  await begin(p);for(let i=0;i<3;i++)await step(p);
  await regs(p,{t1:4,t6:0});await expect(p.locator('[data-live-step="inputs"]')).toContainText("mask result");await expect(l(p,"chapter4-status")).not.toContainText("inspect_result");
  await l(p,"stop").press("Enter");await expect(l(p,"state-badge")).toHaveText("Stopped");
  const repaired=starter.replace("andi t6, t4, 3","andi t6, t4, 7");
  for(const [offset,flag,value] of [[0,1,"0x0807060504030201"],[8,1,"0x100f0e0d0c0b0a09"],[16,1,"0x1817161514131211"],[4,0,-1],[12,0,-1],[1,0,-1],[-8,0,-1],[24,0,-1]]){
    await fillSource(p,repaired.replace("li t1, 4","li t1, "+offset));await begin(p);
    let steps=0,loads=0;
    while(!(await l(p,"chapter4-status").textContent()).includes("inspect_result")){
      if(await l(p,"chapter4-access").isVisible())loads++;
      expect(++steps).toBeLessThan(10);await step(p);
    }
    expect(loads).toBe(flag);await regs(p,{t1:offset,t2:value,t3:flag});
    await expect(l(p,"chapter4-meaning")).toContainText(flag+" actual load instruction(s)");
    await expect(l(p,"chapter4-meaning")).toContainText("accepted-load flag");
    if(offset===4){await expect(p.locator('[data-live-step="destination"]')).toBeInViewport({ratio:1});await p.screenshot({path:".artifacts/chapter4-4-4-repair-reject-action.png"});}
    await finish(p);
  }
  await exportExact(p,repaired.replace("li t1, 4","li t1, 24"));
});

test("4.4 direct positive target action viewport matrix",async({page:p},info)=>{
  test.skip(info.project.name!=="desktop","explicit viewport dimensions");
  test.setTimeout(180000);
  const starter=await source("alignment-and-target-behavior-target");
  for(const width of [360,768,1024,1440])for(const theme of ["light","dark"]){
    await p.setViewportSize({width,height:width===360?800:1000});await p.goto("/lessons/alignment-and-target-behavior/");await setTheme(p,theme);
    await expect(l(p,"workspace-tools-toggle")).toBeVisible();await p.locator('[data-chapter-draft="target"]').click();
    await fillSource(p,starter.replace("li t1, 8","li t1, 4"));
    await l(p,"debug").scrollIntoViewIfNeeded();await l(p,"debug").press("Enter");await paused(p);
    await expect(p.locator('[data-live-step="inputs"]')).toBeInViewport({ratio:1});
    await step(p);await result(p);await regs(p,{t3:4,t2:"0x0c0b0a0908070605"});
    await expect(p.locator('[data-live-step="destination"]')).toBeInViewport({ratio:1});
    const g=await p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect(),d=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();return {sourceGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth,actionTop:a.top,actionBottom:a.bottom,destinationBottom:d.bottom,editorVisible:Math.min(e.bottom,innerHeight)-Math.max(e.top,0),height:innerHeight};});
    expect(Math.abs(g.sourceGap)).toBeLessThanOrEqual(16);expect(Math.abs(g.feedbackGap)).toBeLessThanOrEqual(16);expect(g.overflow).toBe(0);expect(g.editorVisible).toBeGreaterThanOrEqual(60);expect(g.actionTop).toBeGreaterThanOrEqual(0);expect(g.actionBottom).toBeLessThanOrEqual(g.height);expect(g.destinationBottom).toBeLessThanOrEqual(g.height);
    console.log("IV44_DIRECT",JSON.stringify({width,theme,...g}));await p.screenshot({path:`.artifacts/chapter4-4-4-direct-${width}-${theme}.png`});await finish(p);
  }
});

test("4.5 widened unsigned complete drafts, actual loads and separate repair",async({page:p},info)=>{
  test.setTimeout(240000);await go(p,"array-indexing",info);
  const open=key=>p.locator(`[data-chapter-draft="${key}"]`).click();
  const starter=await source("followup-objectives/widened-unsigned-array"),fault=await source("followup-objectives/widened-unsigned-array-exercise");
  const manifest=JSON.parse(await readFile(new URL("followup-objectives/widened-unsigned-array.json",root),"utf8"));
  const generate=(s,c)=>{let index=0;return s.replace(/\.word [^\n]+/g,()=>".word "+c.words[index++]).replace("li t1,4","li t1,"+c.n).replace("li t2,2","li t2,"+c.index);};
  await open("widened-unsigned-array");await expect(l(p,"source")).toHaveValue(starter);
  for(const c of manifest.cases){
    await fillSource(p,generate(starter,c));await resultRun(p);await regs(p,Object.fromEntries(manifest.results.map((r,i)=>[r,c.expected[i]])));
    if(c.expected[1]==="0")await expect(l(p,"chapter4-meaning")).toContainText("placeholder");
    await finish(p);
  }
  for(const c of [manifest.cases[0],manifest.cases[3]]){
    await fillSource(p,generate(starter,c));await openTools(p,"debugger");
    await l(p,"chapter-start-breakpoint").check();
    await p.getByRole("button",{name:"Start debugging",exact:true}).click();await paused(p);
    if(await l(p,"workspace-tools-toggle").getAttribute("aria-expanded")==="true")await l(p,"workspace-tools-toggle").click();
    const A=BigInt(await reg(p,"t0").textContent());let steps=0;
    while(!(await l(p,"chapter4-status").textContent()).includes("inspect_result")){expect(++steps).toBeLessThan(100);await step(p);}
    await expect(l(p,"chapter4-path")).toContainText("Actual selected load(s): "+(c.expected[1]==="1"?hex(A+4n*BigInt(c.index)):"none"));
    await expect(l(p,"chapter4-path")).toContainText("Actual sum load addresses ("+c.n+")");
    await expect(l(p,"chapter4-path")).toContainText("Total observed loads: "+(Number(c.n)+Number(c.expected[1])));
    for(let j=0;j<Number(c.n);j++)await expect(l(p,"chapter4-path")).toContainText(hex(A+4n*BigInt(j)));
    await finish(p);
  }
  await open("widened-unsigned-array-repair");await expect(l(p,"source")).toHaveValue(fault);
  const c=manifest.cases[2],wrong=generate(fault,c),repaired=generate(starter,c);
  await fillSource(p,wrong);await resultRun(p);await regs(p,{s1:-1,s2:1,t3:8,t4:-8});await finish(p);
  await fillSource(p,repaired);await resultRun(p);await regs(p,{s1:4294967295,s2:1,t3:8,t4:34359738360n});
  await expect(p.locator('[data-live-step="destination"]')).toContainText("34359738360");
  await expect(p.locator('[data-live-step="destination"]')).toBeInViewport();await p.screenshot({path:".artifacts/chapter4-4-5-wide-repaired.png"});
  await finish(p);await exportExact(p,repaired);
  await open("widened-unsigned-array");await expect(l(p,"source")).toHaveValue(generate(starter,manifest.cases[3]));
});

test("2.11 early-zero complete drafts, huge corrected count and finite wrong path",async({page:p},info)=>{
  test.setTimeout(180000);await p.goto("/lessons/loop-sum/");await expect(l(p,"workspace-tools-toggle")).toBeVisible();
  const dir=new URL("../../content/chapter-2/followup-objectives/",import.meta.url);
  const starter=await readFile(new URL("early-zero-halving.s",dir),"utf8"),fault=await readFile(new URL("early-zero-halving-exercise.s",dir),"utf8");
  const manifest=JSON.parse(await readFile(new URL("early-zero-halving.json",dir),"utf8"));
  const open=key=>p.locator(`[data-chapter-draft="${key}"]`).click();
  const generate=(s,v,n)=>s.replace("li t0,8","li t0,"+v).replace("li t1,-1","li t1,"+n);
  const check=async values=>{await expect(l(p,"objective-followup-status")).toContainText("Paused at inspect_result");for(const [i,r] of ["t0","t1","t2"].entries())await expect(p.locator(`[data-objective-register="${r}"]`)).toContainText(hex(values[i]));};
  await open("early-zero-halving");await expect(l(p,"source")).toHaveValue(starter);
  for(const row of manifest.cases){
    await fillSource(p,generate(starter,row[0],row[1]));await l(p,"run").press("Enter");await paused(p);await check(row.slice(2));await finish(p);
  }
  await open("early-zero-halving-repair");await expect(l(p,"source")).toHaveValue(fault);
  // Huge incorrect case is only inspected at the first check. Never execute to completion.
  await fillSource(p,generate(fault,"0","-1"));await begin(p);await expect(l(p,"objective-branch-trace")).toContainText("Before BEQ");await step(p);
  await expect(l(p,"objective-branch-trace")).toContainText("fall-through");
  await expect(l(p,"objective-branch-trace")).toContainText("0 linked SRLI");
  await l(p,"stop").press("Enter");await expect(l(p,"state-badge")).toHaveText("Stopped");
  await fillSource(p,generate(fault,"0","3"));await begin(p);
  let steps=0;while(!(await l(p,"objective-followup-status").textContent()).includes("inspect_result")){expect(++steps).toBeLessThan(25);await step(p);}
  await check([0,0,3]);await expect(l(p,"objective-branch-trace")).toContainText("3 linked SRLI");await finish(p);
  const repaired=generate(starter,"1","3");await fillSource(p,repaired);
  await openTools(p,"debugger");await l(p,"chapter-breakpoint").check();await p.getByRole("button",{name:"Start debugging",exact:true}).click();await paused(p);await check([0,2,1]);await finish(p);await exportExact(p,repaired);
});

test("4.4 current target stale/error/reset, exact export and saved offline replay",async({page:p,context},info)=>{
  test.skip(info.project.name!=="desktop","one saved release suffices");
  test.setTimeout(180000);
  const pack=await packagedRelease(context),base=pack.base;
  try {
  await p.goto(base+"/");await l(p,"app-status-open").click();await l(p,"download-update").click();
  await expect(l(p,"version-status")).toContainText("Downloaded and ready",{timeout:110000});
  await context.setOffline(true);
    await go(p,"alignment-and-target-behavior",info,base);await p.locator('[data-chapter-draft="target"]').click();
    const starter=await source("alignment-and-target-behavior-target"),edited=starter.replace("li t1, 8","li t1, 4");
    await fillSource(p,edited);await begin(p);await step(p);await result(p);await regs(p,{t2:"0x0c0b0a0908070605",t3:4});await finish(p);await exportExact(p,edited);
    await p.reload();await p.locator('[data-chapter-draft="target"]').click();await expect(l(p,"source")).toHaveValue(edited);
    await begin(p);await step(p);await regs(p,{t2:"0x0c0b0a0908070605"});
    await fillSource(p,edited.replace("ld t2, 0(t4)","not_an_instruction t2, 0(t4)"));
    await expect(l(p,"chapter-live-step")).toBeHidden();await expect(l(p,"chapter4-status")).toContainText("Source changed");
    await openTools(p,"debugger");await p.getByRole("button",{name:"Start debugging",exact:true}).click();
    await expect(l(p,"state-badge")).toHaveText("Error",{timeout:45000});await expect(l(p,"chapter-live-step")).toBeHidden();
    await l(p,"restore").click();await expect(l(p,"source")).toHaveValue(starter);
    if(await l(p,"workspace-tools-toggle").getAttribute("aria-expanded")==="true")await l(p,"workspace-tools-toggle").click();
    await begin(p);await step(p);await result(p);await regs(p,{t2:"0x100f0e0d0c0b0a09",t3:0});await finish(p);
    console.log("IV44_OFFLINE",edited.length);
    await p.goto(base+"/lessons/array-indexing/");await expect(l(p,"workspace-tools-toggle")).toBeVisible();
    await p.locator('[data-chapter-draft="widened-unsigned-array"]').click();
    const wide=(await source("followup-objectives/widened-unsigned-array")).replace(/\.word [^\n]+/g,".word 0xffffffff").replace("li t1,4","li t1,8").replace("li t2,2","li t2,7");
    await fillSource(p,wide);await resultRun(p);await regs(p,{s1:4294967295,s2:1,t3:8,t4:34359738360n});await finish(p);await exportExact(p,wide);
    await p.goto(base+"/lessons/loop-sum/");await expect(l(p,"workspace-tools-toggle")).toBeVisible();await p.locator('[data-chapter-draft="early-zero-halving"]').click();
    const early=await readFile(new URL("../../content/chapter-2/followup-objectives/early-zero-halving.s",import.meta.url),"utf8");
    await fillSource(p,early);await l(p,"run").press("Enter");await paused(p);
    await expect(l(p,"objective-followup-status")).toContainText("Paused at inspect_result");
    await expect(p.locator('[data-live-step="destination"]')).toContainText("18446744073709551611");await finish(p);await exportExact(p,early);
    console.log("IV_FOLLOWUP_OFFLINE",JSON.stringify({wide:wide.length,early:early.length}));
  }finally{await pack.close();}
});

test("approved objective follow-ups direct corrected results at all viewport themes",async({page:p},info)=>{
  test.skip(info.project.name!=="desktop","explicit viewport dimensions");
  test.setTimeout(240000);
  const wide=await source("followup-objectives/widened-unsigned-array");
  const completeWide=wide.replace(/\.word [^\n]+/g,".word 0xffffffff").replace("li t1,4","li t1,8").replace("li t2,2","li t2,7");
  const early=await readFile(new URL("../../content/chapter-2/followup-objectives/early-zero-halving.s",import.meta.url),"utf8");
  for(const [route,key,program,expected] of [
    ["array-indexing","widened-unsigned-array",completeWide,"34359738360"],
    ["loop-sum","early-zero-halving",early,"18446744073709551611"]
  ])for(const width of [360,768,1024,1440])for(const theme of ["light","dark"]){
    await p.setViewportSize({width,height:width===360?800:1000});await p.goto("/lessons/"+route+"/");await setTheme(p,theme);
    await expect(l(p,"workspace-tools-toggle")).toBeVisible();await p.locator(`[data-chapter-draft="${key}"]`).click();await fillSource(p,program);
    await l(p,"run").scrollIntoViewIfNeeded();await l(p,"run").press("Enter");await paused(p);
    const target=p.locator('[data-live-step="destination"]');await expect(target).toContainText(expected);await expect(target).toBeInViewport({ratio:1});
    const g=await p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),a=document.querySelector(".build-toolbar").getBoundingClientRect(),r=document.querySelector("#chapter-live-step").getBoundingClientRect(),d=document.querySelector('[data-live-step="destination"]').getBoundingClientRect();return {sourceGap:a.top-e.bottom,feedbackGap:r.top-a.bottom,overflow:document.documentElement.scrollWidth-innerWidth,actionTop:a.top,actionBottom:a.bottom,destinationBottom:d.bottom,editorVisible:Math.min(e.bottom,innerHeight)-Math.max(e.top,0),height:innerHeight};});
    expect(Math.abs(g.sourceGap)).toBeLessThanOrEqual(16);expect(Math.abs(g.feedbackGap)).toBeLessThanOrEqual(16);expect(g.overflow).toBe(0);expect(g.editorVisible).toBeGreaterThanOrEqual(60);expect(g.actionTop).toBeGreaterThanOrEqual(0);expect(g.actionBottom).toBeLessThanOrEqual(g.height);expect(g.destinationBottom).toBeLessThanOrEqual(g.height);
    console.log("IV_FOLLOWUP_DIRECT",JSON.stringify({key,width,theme,...g}));
    await p.screenshot({path:`.artifacts/chapter4-${key}-direct-${width}-${theme}.png`});await finish(p);
  }
});

test("4.4 canonical bridge distinguishes alignment, bounds, accessibility without activating XI fault",async({page:p},info)=>{
 await go(p,"alignment-and-target-behavior",info);
 const bridge=l(p,"after-activities");
 await expect(bridge).toContainText("Alignment, object bounds and accessibility are different checks.");
 await expect(bridge).toContainText("A+8 = aligned and inside; A+4 = misaligned but inside; A+24 = aligned but outside this object, accessibility unknown.");
 await expect(bridge).toContainText("In Chapter XI, lesson 11.7");
 await expect(bridge.locator("a")).toHaveCount(0);
 await expect(p.locator('[data-chapter-draft="guard"]')).toHaveCount(0);
 await expect(p.locator("body")).not.toContainText("Inaccessible guest guard experiment");
 // Use only the existing normal in-object baseline.
 await resultRun(p);await regs(p,{t3:0,t2:"0x100f0e0d0c0b0a09"});await finish(p);
 if(info.project.name==="desktop"){
  for(const width of [360,768,1024,1440])for(const theme of ["light","dark"]){
   await p.setViewportSize({width,height:width===360?800:1000});await setTheme(p,theme);
   await bridge.scrollIntoViewIfNeeded();
   const g=await bridge.evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth};});
   expect(g.left).toBeGreaterThanOrEqual(0);expect(g.right).toBeLessThanOrEqual(g.width);expect(g.overflow).toBeLessThanOrEqual(0);
   console.log("IV44_BRIDGE_GEOMETRY",JSON.stringify({width,theme,...g}));
   await p.screenshot({path:`.artifacts/chapter4-4-4-bridge-${width}-${theme}.png`});
  }
 }
});
