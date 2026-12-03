// Copyright © 2026 Christopher Snow
// Ordinary, mapped source markers and aligned stack allocation/restoration only.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
const base=process.env.BASE_URL??"http://127.0.0.1:4692",out=process.env.ARTIFACTS;
const starter=await readFile(new URL("../content/chapter-11/elf-load-stack.s",import.meta.url),"utf8");
const authored=JSON.parse(await readFile(new URL("../content/chapter-11/elf-load-stack.json",import.meta.url),"utf8"));
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
if(out)await mkdir(out,{recursive:true});
const id=(p,n)=>p.locator("#"+n),field=(p,n)=>id(p,"elf-stack-"+n);
const wait=(p,n)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
async function open(w=360,h=800,theme="light",route=true){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.message));if(route)await p.goto(base+"/lessons/elf-load-stack/");return[p,c];
}
async function geometry(p,tag,initial=false){
 const g=await p.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return{top:r.top,bottom:r.bottom,left:r.left,right:r.right}};const q=s=>document.querySelector(s);
 const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{if(e.closest("[hidden]"))return [];const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(v=>({top:v.top,bottom:v.bottom,left:v.left,right:v.right}));});
 return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scrollY,run:rect(q("#run")),rows};});
 assert.equal(g.overflow,0);for(const r of [g.run,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));
 if(initial)assert.equal(g.scrollY,0);console.log("GEOMETRY",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
async function verify(p,source,value,delta,tag,geo=false){
 await wait(p,"Paused");
 await p.waitForFunction(()=>!document.querySelector("#elf-stack-result").hidden,null,{timeout:60000});
 const text=async n=>field(p,n).textContent(), initial=BigInt(await text("initial")),current=BigInt(await text("current"));
 assert.equal(await text("entry"),await text("declared-entry"));assert.equal(initial%16n,0n);assert.equal(current-initial,BigInt(delta));assert.equal(await text("align"),"0");
 assert.equal(await text("saved"),await text("initial"));assert.equal(await text("s3"),"0");
 const expected=BigInt.asUintN(64,BigInt(value)),bytes=Array.from({length:8},(_,i)=>Number(expected>>BigInt(i*8)&255n).toString(16).padStart(2,"0")).join(" ");
 assert.equal(BigInt(await text("t2")),expected);assert.equal(await text("bytes"),bytes);assert.equal(await text("delta"),String(delta));
 assert.equal(await text("source-hash"),sha(source));assert.match(await text("elf-hash"),/^[a-f0-9]{64}$/);assert.match(await field(p,"detail").textContent(),/ELF declarations only, not observed mapped permissions/);
 console.log("ACTUAL",tag,JSON.stringify({entry:await text("entry"),initial:await text("initial"),current:await text("current"),delta,marker:await text("marker"),bytes,source:await text("source-hash"),elf:await text("elf-hash")}));
 if(geo)await geometry(p,tag);
}
const run=async(p,source,value,delta,tag,geo=false)=>{await id(p,"run").click();await verify(p,source,value,delta,tag,geo)};
const finish=async p=>{await id(p,"continue").click();await wait(p,"Finished");assert.equal(await field(p,"detail").isHidden(),true);assert.equal(await id(p,"chapter-live-step").isHidden(),true)};
const edit=async(p,s)=>{await p.locator(".cm-content").fill(s);assert.equal(await field(p,"detail").isHidden(),true)};
try{
 for(const theme of ["light","dark"]){
  const [p,c]=await open(360,800,theme);assert.equal(await id(p,"source").inputValue(),starter);
  const copy=p.locator("main .lesson-explanation").getByText(authored.before[0],{exact:true});assert.equal(await copy.count(),1);assert.equal(await copy.isVisible(),true);
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);await geometry(p,"initial-"+theme,true);
  await id(p,"debug").click();await wait(p,"Paused");await p.waitForFunction(()=>!document.querySelector("#elf-stack-detail").hidden,null,{timeout:60000});assert.equal(await field(p,"entry").textContent(),await field(p,"declared-entry").textContent());assert.match(await field(p,"status").textContent(),/before the actual first instruction/);assert.equal(await field(p,"result").isHidden(),true);await geometry(p,"entry-"+theme);
  await id(p,"continue").click();await verify(p,starter,"0x1122334455667788",0,"debug-result-"+theme,true);await finish(p);
  await run(p,starter,"0x1122334455667788",0,"normal-"+theme,true);await finish(p);await c.close();
 }
 const [p,c]=await open(1440,1000);
 for(const value of ["0","-1","0x0102030405060708"]){
  const s=starter.replace("0x1122334455667788",value);await edit(p,s);await run(p,s,value,0,"fresh-"+value);await finish(p);
 }
 const s=starter.replace("mv s0,sp","mv s0,sp\n    addi sp,sp,-16").replace("li a0,0","addi sp,sp,16\n    li a0,0");await edit(p,s);
 await run(p,s,"0x1122334455667788",-16,"aligned-allocation");
 const elfHash=await field(p,"elf-hash").textContent();
 if(!await id(p,"download-elf").isVisible())await p.getByRole("button",{name:"Tools",exact:true}).click();
 const elfPending=p.waitForEvent("download");await id(p,"download-elf").click();assert.equal(sha(await readFile(await(await elfPending).path())),elfHash);
 await id(p,"step").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector("#elf-stack-delta").textContent==="0",null,{timeout:60000});assert.equal(await field(p,"current").textContent(),await field(p,"initial").textContent());
 await finish(p);
 if(!await id(p,"download").isVisible())await p.getByRole("button",{name:"Tools",exact:true}).click();
 const srcPending=p.waitForEvent("download");await id(p,"download").click();assert.equal(await readFile(await(await srcPending).path(),"utf8"),s);
 await c.close();
 const [o,oc]=await open(360,800,"dark",false);await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 await o.goto(base+"/lessons/elf-load-stack/");const fresh=starter.replace("0x1122334455667788","0x0102030405060708");await edit(o,fresh);await run(o,fresh,"0x0102030405060708",0,"offline-marker",true);await finish(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("ELF_STACK_POSITIVE_PASS");
}finally{await browser.close()}
