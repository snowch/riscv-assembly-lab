// Copyright © 2026 Christopher Snow
// Canonical IV acceptance; 4.4 covers only approved normal data and guarded repair.
// The inaccessible-page experiment is required in XI, not executed here.
import {expect,test} from "@playwright/test";
import {readFile} from "node:fs/promises";

const publicBase=process.env.CHAPTER_SMOKE_BASE.replace(/\/$/,"")+"/";
const publicURL=path=>new URL(path.replace(/^\/+/,""),publicBase).href;
test.beforeEach(async ({request})=>{
 const response=await request.get(publicURL("release.json"),{headers:{"Cache-Control":"no-cache"}});
 expect(response.ok()).toBeTruthy();
 const manifest=await response.json();
 expect(manifest.commit).toBe("eb377774e03ae0fbad54211fc44bfc124274ddc1");
 expect(manifest.id).toBe("93c72dd1472b3f3d737fe86f66121232147b5eda9949ec899feba5deb134bd10");
 expect(manifest.files).toHaveLength(373);
 console.log("PUBLISHED_CHAPTER4_RELEASE",JSON.stringify({commit:manifest.commit,id:manifest.id,files:manifest.files.length}));
});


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
async function go(p,id,info,base=""){await p.setViewportSize(info.project.name==="phone"?{width:360,height:800}:{width:768,height:1024});await p.goto(publicURL("lessons/"+id+"/"));await expect(l(p,"workspace-tools-toggle")).toBeVisible();await expect(l(p,"source")).toHaveValue(await source(id));}
async function resultRun(p){await expect(l(p,"run")).toHaveText("Run to result");await l(p,"run").press("Enter");await paused(p);await result(p);}
async function capture(p,info,name){await p.screenshot({path:".artifacts/published86-"+name+".png"});}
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

test("4.4 actual aligned in-object edited source",async({page:p},info)=>{
 test.setTimeout(120000);await go(p,"alignment-and-target-behavior",info);
 const program=(await source("alignment-and-target-behavior")).replace("li t1, 8","li t1, 16");
 await fillSource(p,program);await resultRun(p);await regs(p,{t1:16,t2:"0x1817161514131211",t3:0});
 await observedMemory(p,"bytes",0,"01 02 03 04 05 06 07 08 09 0a 0b 0c 0d 0e 0f 10 11 12 13 14 15 16 17 18");
 await capture(p,info,"4-4");await finish(p);await exportExact(p,program);
});
test("2.11 approved early-zero secondary edited result",async({page:p})=>{
 test.setTimeout(120000);await p.goto(publicURL("lessons/loop-sum/"));
 await p.locator('[data-chapter-draft="countdown-halving"]').click();
 const starter=await readFile(new URL("../../content/chapter-2/followup-objectives/countdown-halving.s",import.meta.url),"utf8");
 await expect(l(p,"source")).toHaveValue(starter);
 const edited=starter.replace("li t0,128","li t0,0").replace("li t1,3","li t1,8");
 await fillSource(p,edited);await l(p,"run").press("Enter");await paused(p);
 await expect(l(p,"objective-followup-status")).toContainText("Paused at inspect_result");
 for(const r of ["t2","t3"])await expect(p.locator('[data-live-step="destination"]')).toContainText(r+" = "+hex(0));
 await finish(p);await exportExact(p,edited);
});
test("Chapter IV actual public saved release edited source replay offline",async({page:p,context},info)=>{
 test.setTimeout(240000);await p.goto(publicURL(""));
 try{
 await l(p,"app-status-open").click();await l(p,"download-update").click();
 await expect(l(p,"version-status")).toContainText("Downloaded and ready",{timeout:160000});
 await context.setOffline(true);await go(p,"record-layout",info);
 const edited=(await source("record-layout")).replace("li t1,1","li t1,2");
 await fillSource(p,edited);await resultRun(p);await regs(p,{t3:3,t4:-1,t5:310});
 await observedMemory(p,"records",40,"36 01 00 00 00 00 00 00");await finish(p);await exportExact(p,edited);
 await p.reload();await expect(l(p,"source")).toHaveValue(edited);
 await resultRun(p);await regs(p,{t4:-1,t5:310});await capture(p,info,"offline-record");await finish(p);
 }finally{await context.setOffline(false);}
});

test("4.5 approved widened unsigned secondary actual edited result",async({page:p},info)=>{
 test.setTimeout(120000);await go(p,"array-indexing",info);
 const starter=await source("followup-objectives/widened-unsigned-array");
 await p.locator('[data-chapter-draft="widened-unsigned-array"]').click();
 await expect(l(p,"source")).toHaveValue(starter);
 const edited=starter.replace(/\.word [^\n]+/g,".word 0xffffffff").replace("li t1,4","li t1,8").replace("li t2,2","li t2,7");
 await fillSource(p,edited);await resultRun(p);
 await regs(p,{s1:4294967295n,s2:1,t3:8,t4:34359738360n});
 await expect(p.locator('[data-live-step="destination"]')).toContainText("34359738360");
 await capture(p,info,"4-5-widened");await finish(p);await exportExact(p,edited);
 console.log("PUBLISHED_IV_WIDENED",JSON.stringify({unsignedSelected:"4294967295",count:8,total:"34359738360"}));
});
