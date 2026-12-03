// Copyright © 2026 Christopher Snow
// Ordinary positive user stdout writes only; no kernel debugger/fault path.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
const base=process.env.BASE_URL??"http://127.0.0.1:4694",out=process.env.ARTIFACTS;
const starter=await readFile(new URL("../content/chapter-11/ecall-write.s",import.meta.url),"utf8");
const authored=JSON.parse(await readFile(new URL("../content/chapter-11/ecall-write.json",import.meta.url),"utf8"));
const sha=x=>createHash("sha256").update(x).digest("hex");
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
const id=(p,n)=>p.locator("#"+n),field=(p,n)=>id(p,"ecall-write-"+n);
const wait=(p,n)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
async function open(w=360,h=800,theme="light",route=true){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.message));if(route)await p.goto(base+"/lessons/ecall-write/");return[p,c];
}
async function geometry(p,tag,initial=false){
 const g=await p.evaluate(()=>{const r=e=>{const v=e.getBoundingClientRect();return{top:v.top,bottom:v.bottom,left:v.left,right:v.right}};const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{if(e.closest("[hidden]"))return [];const v=document.createRange();v.selectNodeContents(e);return [...v.getClientRects()].map(x=>({top:x.top,bottom:x.bottom,left:x.left,right:x.right}));});return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,run:r(document.querySelector("#run")),rows};});
 assert.equal(g.overflow,0);for(const r of [g.run,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));if(initial)assert.equal(g.scroll,0);
 console.log("GEOMETRY",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
async function verify(p,source,n,stdout,tag,geo=false){
 await wait(p,"Paused");await p.waitForFunction(t=>document.querySelector("#ecall-write-saved").textContent===t&&!document.querySelector("#ecall-write-saved").hidden,"Actual saved result s0 "+n,{timeout:60000});
 assert.equal(await field(p,"status").textContent(),"At actual linked inspect_result");assert.equal(await field(p,"return").textContent(),"Actual a0 "+n);
 assert.equal(await field(p,"output").textContent(),stdout||"(empty)");assert.equal(await field(p,"source-hash").textContent(),sha(source));assert.match(await field(p,"elf-hash").textContent(),/^[a-f0-9]{64}$/);
 console.log("ACTUAL",tag,JSON.stringify({pc:await field(p,"pc").textContent(),a0:n,s0:n,stdout,source:await field(p,"source-hash").textContent(),elf:await field(p,"elf-hash").textContent()}));if(geo)await geometry(p,tag);
}
const run=async(p,s,n,stdout,tag,geo=false)=>{await id(p,"run").click();await verify(p,s,n,stdout,tag,geo)};
const clear=async p=>{assert.equal(await field(p,"detail").isHidden(),true);assert.equal(await id(p,"chapter-live-step").isHidden(),true)};
const finish=async p=>{await id(p,"continue").click();await wait(p,"Finished");await clear(p)};
const edit=async(p,s)=>{await p.locator(".cm-content").fill(s);await clear(p)};
try{
 const fresh=starter.replace('.ascii "Hi\\n"','.ascii "A\\n"').replace("li a2,3","li a2,2");
 if(!process.env.OFFLINE_ONLY){
 for(const theme of ["light","dark"]){
  const [p,c]=await open(360,800,theme);assert.equal(await id(p,"source").inputValue(),starter);
  const copy=p.locator("main .lesson-explanation").getByText(authored.before[0],{exact:true});assert.equal(await copy.count(),1);assert.equal(await copy.isVisible(),true);
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);await geometry(p,"initial-"+theme,true);
  await id(p,"debug").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector("#ecall-write-status").textContent==="Before actual linked call_write",null,{timeout:60000});
  const call=BigInt(await field(p,"pc").textContent());assert.match(await field(p,"args").textContent(),/Actual arguments: a0 1 · a1 0x[0-9a-f]+ · a2 3 · a7 16/);assert.equal(await field(p,"return").isHidden(),true);await geometry(p,"call-"+theme);
  await id(p,"step").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector("#ecall-write-status").textContent==="At actual linked after_write",null,{timeout:60000});
  assert.equal(BigInt(await field(p,"pc").textContent()),call+4n);assert.match(await field(p,"transition").textContent(),/Actual user step observed.*no intermediate kernel pause/);assert.equal(await field(p,"return").textContent(),"Actual a0 3");assert.equal(await field(p,"output").textContent(),"Hi\n");await geometry(p,"return-"+theme);
  console.log("USER_STEP",theme,call.toString(16),await field(p,"pc").textContent(),await field(p,"return").textContent(),JSON.stringify(await field(p,"output").textContent()));
  await id(p,"continue").click();await verify(p,starter,3,"Hi\n","debug-result-"+theme,true);await finish(p);
  await run(p,starter,3,"Hi\n","normal-"+theme,true);await finish(p);await c.close();
 }
 const [p,c]=await open(1440,1000);
 for(const [s,n,stdout] of [[fresh,2,"A\n"],[starter.replace("li a2,3","li a2,0"),0,""],[starter.replace("li a2,3","li a2,1"),1,"H"]]){
  await edit(p,s);await run(p,s,n,stdout,"fresh-"+n);
  if(n===2){
   const h=await field(p,"elf-hash").textContent();if(!await id(p,"download-elf").isVisible())await p.getByRole("button",{name:"Tools",exact:true}).click();
   const pending=p.waitForEvent("download");await id(p,"download-elf").click();assert.equal(sha(await readFile(await(await pending).path())),h);
   const sourcePending=p.waitForEvent("download");await id(p,"download").click();assert.equal(await readFile(await(await sourcePending).path(),"utf8"),s);
  }
  await finish(p);
 }
 await run(p,starter.replace("li a2,3","li a2,1"),1,"H","before-edit");await edit(p,fresh);await run(p,fresh,2,"A\n","fresh-after-edit");await id(p,"stop").click();await wait(p,"Stopped");await clear(p);await c.close();
 }
 const [o,oc]=await open(360,800,"dark",false);await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);await o.goto(base+"/lessons/ecall-write/");await edit(o,fresh);await run(o,fresh,2,"A\n","offline-write",true);await finish(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("ECALL_WRITE_POSITIVE_PASS");
}finally{await browser.close();}
