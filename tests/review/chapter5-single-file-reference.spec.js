// Copyright © 2026 Christopher Snow
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {fillSource} from "../browser/editor-helpers.js";
import {setTheme} from "../browser/theme-control.js";
const read=path=>readFile(new URL("../../content/chapter-5/"+path,import.meta.url),"utf8");
const keep=await read("followup-objectives/keep-value-across-call.s"),keepRepair=await read("followup-objectives/keep-value-across-call-exercise.s");
const rec=await read("stack-arguments-recursion.s"),recRepair=await read("stack-arguments-recursion-exercise.s");
const route=id=>"/lessons/"+id+"/";
const badge=p=>p.locator("#state-badge"),sum=p=>p.locator("[data-live-step=destination]");
const actual=(p,reg)=>p.locator('[data-call-register="'+reg+'"]');
const paused=p=>expect(badge(p)).toHaveText("Paused",{timeout:45000});
const pc=async p=>(await p.locator("#callstack-pc").innerText()).match(/0x[0-9a-f]+/)[0];
const sourceKeep=(src,a,b)=>src.replace("li a0,7","li a0,"+a).replace("li a1,5","li a1,"+b);
const fixedKeep=src=>src.replace("mv t0,a0","mv s0,a0").replace("add a0,a0,t0","add a0,a0,s0").replace("    ld ra,8(sp)","    ld s0,0(sp)\n    ld ra,8(sp)");
const sourceRec=(src,a,b,n)=>src.replace("li a0,7","li a0,"+a).replace("li t0,9","li t0,"+b).replace("li a0,5","li a0,"+n);
const fixedRec=src=>src.replace("add a0,a0,a1","add a0,a0,t0").replace("base:\n    li a0,0","base:\n    li a0,1");
async function select(p,key){if(key)await p.locator('#chapter-'+key+' [data-chapter-draft="'+key+'"]').click();}
async function geometry(p){
 return p.evaluate(()=>{
  const r=s=>document.querySelector(s).getBoundingClientRect(),editor=r("#source-editor"),bar=r(".build-toolbar"),primary=r(".build-toolbar .primary"),live=r("#chapter-live-step"),dest=r("[data-live-step=destination]");
  return {gap:bar.top-editor.bottom,feedback:live.top-bar.bottom,overflow:document.documentElement.scrollWidth-innerWidth,primaryCount:[...document.querySelectorAll(".build-toolbar button.primary")].filter(x=>x.getClientRects().length).length,primaryTop:primary.top,primaryBottom:primary.bottom,destTop:dest.top,destBottom:dest.bottom,visible:Math.min(editor.bottom,innerHeight)-Math.max(editor.top,0),height:innerHeight};
 });
}
async function run(p,expected){
 const button=p.locator("#run");await expect(button).toHaveText("Run to result");await expect(p.locator("#debug")).toBeVisible();
 await button.scrollIntoViewIfNeeded();await button.press("Enter");await paused(p);
 for(const [key,value] of Object.entries(expected)){await expect(actual(p,key)).toHaveText(String(value));await expect(sum(p)).toContainText(key+" = "+value);}
 await expect(sum(p)).toContainText("sp matches actual entry");await expect(sum(p)).toBeInViewport({ratio:1});
 const read=(await p.locator("#callstack-initial").textContent()).match(/Actual entry sp = (0x[0-9a-f]+) · current sp = (0x[0-9a-f]+) · same/);
 expect(read).not.toBeNull();expect(read[1]).toBe(read[2]);
 const linked=(await p.locator("#chapter-breakpoint-status").textContent()).match(/Linked inspect_result at (0x[0-9a-f]+)/);
 expect(linked).not.toBeNull();expect(BigInt(await pc(p))).toBe(BigInt(linked[1]));
 const g=await geometry(p);expect(g.gap).toBe(0);expect(g.feedback).toBe(0);expect(g.overflow).toBe(0);expect(g.primaryCount).toBe(1);expect(g.visible).toBeGreaterThanOrEqual(60);expect(g.primaryTop).toBeGreaterThanOrEqual(0);expect(g.primaryBottom).toBeLessThanOrEqual(g.height);expect(g.destTop).toBeGreaterThanOrEqual(0);expect(g.destBottom).toBeLessThanOrEqual(g.height);
 return {geometry:g,pc:linked[1],entrySp:read[1],currentSp:read[2],result:await sum(p).textContent()};
}
for(const [id,key,variant,original] of [
 ["nested-call-repair","keep-value-across-call","keep",keep],
 ["nested-call-repair","keep-value-repair","keep-repair",keepRepair],
 ["stack-arguments-recursion",null,"recursion",rec],
 ["stack-arguments-recursion","exercise","recursion-repair",recRepair],
])test("single-file direct "+variant+" all viewports/themes",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","explicit matrix");test.setTimeout(240000);
 for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  await p.setViewportSize({width,height});await p.goto(route(id));await setTheme(p,theme);await expect(p.locator("#workspace-tools-toggle")).toBeVisible();await select(p,key);
  await expect(p.locator("#source")).toHaveValue(original);
  const [a,b,n]=width===360?[0,9,0]:width===768?[-5,9,1]:width===1024?[3,-8,2]:[15,11,6];
  const isKeep=variant.startsWith("keep"),repair=variant.endsWith("repair");
  const edited=isKeep?sourceKeep(repair?fixedKeep(original):original,a,b):sourceRec(repair?fixedRec(original):original,a,b,n);
  expect(edited).not.toBe(original);await fillSource(p,edited);
  const expected=isKeep?{s1:a+2*b,s0:77,s3:0}:{s1:a+b,s2:Array.from({length:n},(_,i)=>i+1).reduce((x,y)=>x*y,1),s3:0};
  const result=await run(p,expected);if(isKeep){await expect(sum(p)).toContainText("Returned value");await expect(sum(p)).toContainText("Caller s0 restored?");await expect(sum(p)).toContainText("Stack balanced?");}
  console.log("SINGLE_FILE_DIRECT",JSON.stringify({variant,width,height,theme,...result}));
  await p.screenshot({path:".artifacts/single-file-"+variant+"-"+width+"-"+theme+".png"});
  await p.locator("#continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:45000});await expect(p.locator("#chapter-live-step")).toBeHidden();
  await fillSource(p,original);
 }
});
async function start(p){await p.locator("#debug").click();await paused(p);}
async function step(p){const old=await pc(p);await p.locator("#step").click();await paused(p);await expect.poll(()=>pc(p)).not.toBe(old);}
async function expand(p,id){const d=p.locator("#"+id);if(!await d.evaluate(x=>x.open))await d.locator("summary").click();}
test("actual keep-value frame slot0 is observed s0; history is not padding/live slot",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one manual trace");test.setTimeout(120000);
 await p.goto(route("nested-call-repair"));await select(p,"keep-value-across-call");await start(p);
 await step(p);await step(p);await step(p);await step(p);
 await expand(p,"callstack-slot-details");await expect(p.locator("#callstack-slot0-label")).toContainText("observed store of s0");await expect(p.locator("#callstack-frame-padding")).toBeHidden();
 await expect(p.locator("#callstack-slot0-bytes > div code:last-child").first()).toHaveText("4d");
 await p.locator("#callstack-slot0").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/single-file-saved-s0.png"});
 for(let i=0;i<30;i++){if((await p.locator("#callstack-pc").textContent()).includes("inspect_result"))break;await step(p);}
 await expect(actual(p,"s1")).toHaveText("17");await expect(actual(p,"s0")).toHaveText("77");await expect(actual(p,"s3")).toHaveText("0");
 await expect(p.locator("#callstack-depth")).toContainText("reservations: 0");await expand(p,"callstack-history");await expect(p.locator("#callstack-history0-label")).toContainText("historical bytes, not a live slot");
 await p.locator("#callstack-history0").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/single-file-historical-s0.png"});await p.locator("#stop").click();await expect(p.locator("#chapter-live-step")).toBeHidden();
});
test("actual ninth argument and two recursive reservations, base and unwind",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one manual trace");test.setTimeout(180000);
 await p.goto(route("stack-arguments-recursion"));await fillSource(p,sourceRec(rec,3,-8,2));await start(p);
 let ninth=false,local=false,maxDepth=0,finished=false;
 for(let i=0;i<65;i++){
  if((await p.locator("#callstack-pc").textContent()).includes("inspect_result")){finished=true;break;}
  await step(p);
  const depthText=await p.locator("#callstack-depth").textContent(),depth=Number(depthText.match(/reservations: (\d+)/)?.[1]??0);
  maxDepth=Math.max(maxDepth,depth);
  const label=await p.locator("#callstack-slot0-label").textContent();
  if(!ninth&&label.includes("observed store of t0")){
   ninth=true;await expand(p,"callstack-slot-details");await expect(p.locator("#callstack-slot0-bytes > div code:last-child").first()).toHaveText("f8");
   await p.locator("#callstack-slot0").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/single-file-ninth-argument.png"});
  }
  if(!local&&label.includes("observed store of a0")){
   local=true;await expand(p,"callstack-slot-details");await expect(p.locator("#callstack-slot0-bytes > div code:last-child").first()).toHaveText("02");
   await p.locator("#callstack-slot0").scrollIntoViewIfNeeded();await p.screenshot({path:".artifacts/single-file-recursive-local.png"});
  }
 }
 expect(ninth).toBeTruthy();expect(local).toBeTruthy();expect(maxDepth).toBe(2);expect(finished).toBeTruthy();
 await expect(actual(p,"s1")).toHaveText("-5");await expect(actual(p,"s2")).toHaveText("2");await expect(actual(p,"s3")).toHaveText("0");await expect(p.locator("#callstack-depth")).toContainText("reservations: 0");
 await p.locator("#stop").click();await expect(p.locator("#chapter-live-step")).toBeHidden();
});

test("current secondary and recursion independent repair outcomes in same editable drafts",async({page:p},info)=>{
 test.skip(info.project.name!=="desktop","one same-draft repair sequence");test.setTimeout(180000);
 for(const [id,key,source,repair,expected] of [
  ["nested-call-repair","keep-value-repair",keepRepair,[keepRepair,keepRepair.replace("mv t0,a0","mv s0,a0").replace("add a0,a0,t0","add a0,a0,s0"),fixedKeep(keepRepair)],[{s1:109,s0:77,s3:0},{s1:17,s0:7,s3:0},{s1:17,s0:77,s3:0}]],
  ["stack-arguments-recursion","exercise",recRepair,[recRepair,recRepair.replace("add a0,a0,a1","add a0,a0,t0"),fixedRec(recRepair)],[{s1:9,s2:0,s3:0},{s1:16,s2:0,s3:0},{s1:16,s2:120,s3:0}]],
 ]){
  await p.goto(route(id));await select(p,key);await expect(p.locator("#source")).toHaveValue(source);
  for(let i=0;i<repair.length;i++){if(i)await fillSource(p,repair[i]);const r=await run(p,expected[i]);console.log("SINGLE_FILE_REPAIR",JSON.stringify({id,step:i,...r}));await p.locator("#continue").click();await expect(badge(p)).toHaveText("Finished",{timeout:45000});await expect(p.locator("#chapter-live-step")).toBeHidden();}
 }
});
