// Positive normal 12.6 reference only; no faulty or corrupted-state exercise.
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { readSourceZip } from "../../site/course/zip.js";
import { setTheme } from "../browser/theme-control.js";
import { fillSource } from "../browser/editor-helpers.js";
const folder=new URL("../../content/chapter-12/trap-save-restore/",import.meta.url);
const source=await readFile(new URL("lesson.s",folder),"utf8"), linker=await readFile(new URL("lab.ld",folder),"utf8");
const route="/lessons/trap-save-restore/";
const dest=p=>p.locator("[data-live-step=destination]");
const rows=p=>p.locator("#trap-boundary-rows > li");
const words=p=>p.locator("#trap-frame-words > li");
const status=p=>p.locator("#trap-status");
const badge=p=>p.locator("#state-badge");
async function open(p){await p.goto(route);await expect(p.locator("#source")).toHaveValue(source);}
async function pause(p){await expect(badge(p)).toHaveText("Paused",{timeout:45000});}
async function run(p,t0=4660,t1=22136){await expect(p.locator("#run")).toHaveText("Run to result");await p.locator("#run").click();await pause(p);await expect(status(p)).toHaveText("Paused at actual inspect_result.");await expect(dest(p)).toHaveText("Actual t2 = 8 · t0 = "+t0+" · t1 = "+t1);}
async function next(p){await p.locator("#continue").click();await pause(p);}
async function choose(p,name,value){await p.locator("#project-file-picker").selectOption(name);await expect(p.locator("#source")).toHaveValue(value);}
test("normal 12.6 exact complete visible files and real named debugger boundaries",async({page:p})=>{
 await open(p);await choose(p,"lab.ld",linker);await choose(p,"lesson.s",source);
 await run(p);await expect(p.locator("#trap-result")).toContainText("0x8000000000000007");await expect(p.locator("#trap-result")).toContainText("Observed scratch values and SP match");
 await expect(rows(p)).toHaveCount(0); // normal result did not record prior pauses.
 await p.locator("#stop").click();await expect(p.locator("#chapter-live-step")).toBeHidden();
 await p.locator("#debug").click();await pause(p);await expect(status(p)).toContainText("actual linked handler");
 await next(p);await expect(status(p)).toContainText("after the four actual stores");
 await expect(dest(p)).toContainText("Actual saved t2 = 8");await expect(rows(p)).toHaveCount(1);
 const frame=await rows(p).nth(0).textContent();
 await expect(words(p)).toHaveCount(4);
 const saved=await words(p).allTextContents();
 for(const [i,value] of ["1234","5678","0008"].entries())
  expect(saved[i]).toMatch(new RegExp("^t"+i+" · address 0x[0-9a-f]+ · value 0x"+value.padStart(16,"0")+"$"));
 const addresses=saved.map(word=>BigInt(word.match(/address (0x[0-9a-f]+)/)[1]));
 for(let i=1;i<addresses.length;i++)expect(addresses[i]-addresses[i-1]).toBe(8n);
 expect(saved[3]).toMatch(/^t3 · address 0x[0-9a-f]+ · value 0x[0-9a-f]+$/);
 await p.locator("#trap-boundaries summary").click();
 await p.screenshot({path:"/tmp/c116-trap-frame.png"});
 // Optional normal instruction stepping, not fabricated retrospective evidence.
 for(let i=0;i<10&&!((await status(p).textContent()).includes("before actual compare store"));i++){
  await p.locator("#step").click();await pause(p);
 }
 await expect(status(p)).toHaveText("Paused before actual compare store.");
 await p.locator("#step").click();await pause(p);
 await expect(status(p)).toHaveText("Paused after actual compare store Step.");
 const compare=await p.locator("#trap-compare-observation").textContent();
 expect(compare).toContain("address operand 0x0000000002004000");expect(compare).toContain("value operand 0xffffffffffffffff");expect(compare).toContain("No device readback observed here.");
 const [compareFrom,compareTo]=[...compare.matchAll(/pause (\d+)/g)].map(m=>Number(m[1]));
 expect(compareTo).toBe(compareFrom+1);
 await next(p);await expect(status(p)).toHaveText("Paused at actual mret.");await expect(rows(p)).toHaveCount(2);
 const before=await rows(p).nth(1).textContent();expect(before).toContain("actual t2 = 8");expect(before).toContain("mepc copied to s2");expect(before).toContain("matches observed handler entry SP");
 await p.screenshot({path:"/tmp/c116-trap-before-mret.png"});
 await p.locator("#step").click();await pause(p);await expect(status(p)).toHaveText("Paused after actual mret Step.");
 await expect(rows(p)).toHaveCount(3);
 const resumed=await rows(p).nth(2).textContent();expect(resumed).toContain("matches observed mepc");expect(resumed).toContain("t2 = 8");
 const [resumeTo,resumeFrom]=[...resumed.matchAll(/pause (\d+)/g)].map(m=>Number(m[1]));
 expect(resumeTo).toBe(resumeFrom+1);
 expect(resumeFrom).toBe(Number(before.match(/pause (\d+)/)[1]));
 await p.screenshot({path:"/tmp/c116-trap-resumed.png"});
 await expect(rows(p).nth(0)).toHaveText(frame); // same original address/pause, not current SP.
 expect(await words(p).allTextContents()).toEqual(saved);
 await next(p);await expect(status(p)).toHaveText("Paused at actual inspect_result.");await expect(dest(p)).toHaveText("Actual t2 = 8 · t0 = 4660 · t1 = 22136");await expect(rows(p)).toHaveCount(3);
 const checkpoint=await p.locator("#trap-result").textContent();
 console.log("ACTUAL_POSITIVE_TRAP "+JSON.stringify({frame,saved,compare,before,resumed,checkpoint}));
 await p.screenshot({path:"/tmp/c116-trap-debug-result.png"});
 await p.locator("#stop").click();await expect(p.locator("#chapter-live-step")).toBeHidden();await expect(rows(p)).toHaveCount(0);
 const dl=p.waitForEvent("download");await p.locator("#download").click();const archive=await(await dl).path();
 const got=await readSourceZip(new Blob([await readFile(archive)]));expect({...got}).toEqual({"lesson.s":source,"lab.ld":linker});
});
for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"])test("positive direct sentinel and DELTA edits give actual current readings "+width+" "+theme,async({page:p})=>{
 await p.setViewportSize({width,height});await open(p);await setTheme(p,theme);
 const edits=[[".equ DELTA,10000",".equ DELTA,1000"],["li t0,0x1234","    li t0,7"],["li t1,0x5678","    li t1,9"]];
 for(const [old,value] of edits){
  const line=p.locator(".cm-line").filter({hasText:old});await expect(line).toHaveCount(1);await line.scrollIntoViewIfNeeded();
  const geometry=await line.evaluate(el=>{const s=el.closest(".cm-scroller"),r=s.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(el);const t=range.getBoundingClientRect();return{left:t.left,right:t.right,editorLeft:r.left,editorRight:r.right,scrollLeft:s.scrollLeft};});
  expect(geometry.scrollLeft).toBe(0);expect(geometry.left).toBeGreaterThanOrEqual(geometry.editorLeft);expect(geometry.right).toBeLessThanOrEqual(geometry.editorRight);
  console.log("TRAP_EDIT_GEOMETRY "+JSON.stringify({width,theme,old,geometry}));
  await line.click();await p.keyboard.press("Home");await p.keyboard.press("Home");await p.keyboard.press("Shift+End");await p.keyboard.insertText(value);
 }
 const edited=source.replace(".equ DELTA,10000",".equ DELTA,1000").replace("    li t0,0x1234","    li t0,7").replace("    li t1,0x5678","    li t1,9");
 await expect(p.locator("#source")).toHaveValue(edited);
 await p.screenshot({path:"/tmp/c116-trap-refined-"+width+"-"+theme+"-edit.png"});
 await run(p,7,9);
 await expect(p.locator("#trap-result")).toContainText("t0 0x0000000000000007");await expect(p.locator("#trap-result")).toContainText("t1 0x0000000000000009");
 expect(await dest(p).isVisible()).toBe(true);
 const geometry=await p.evaluate(()=>{const e=document.querySelector("#source-editor").getBoundingClientRect(),b=document.querySelector("#run").closest(".build-toolbar").getBoundingClientRect(),r=document.querySelector("[data-live-step=destination]").getBoundingClientRect();return{gap:b.top-e.bottom,resultTop:r.top,resultBottom:r.bottom,height:innerHeight,width:innerWidth,pageWidth:document.documentElement.scrollWidth};});
 expect(geometry.pageWidth).toBeLessThanOrEqual(width);expect(Math.abs(geometry.gap)).toBeLessThanOrEqual(1);expect(geometry.resultTop).toBeGreaterThanOrEqual(0);expect(geometry.resultBottom).toBeLessThanOrEqual(height);
 console.log("ACTUAL_POSITIVE_TRAP_VIEWPORT "+JSON.stringify({width,theme,geometry,result:await p.locator("#trap-result").textContent(),summary:await dest(p).textContent()}));
 await p.screenshot({path:"/tmp/c116-trap-refined-"+width+"-"+theme+"-result.png"});
 if(theme==="dark")await fillSource(p,source);
 else await p.locator("#stop").click();
 await expect(p.locator("#chapter-live-step")).toBeHidden();
});

test("comment-only unrecognized edit reports raw actual readings without inferred history",async({page:p})=>{
 await open(p);await fillSource(p,source+"\n# Comment-only local display check\n");
 await run(p);
 await expect(p.locator("#trap-result")).toContainText("Current source differs from the recognized teaching program; raw actual readings.");
 await expect(p.locator("#trap-result")).not.toContainText("match the visible program");
 await expect(rows(p)).toHaveCount(0);
 await p.locator("#stop").click();await expect(p.locator("#chapter-live-step")).toBeHidden();
});
