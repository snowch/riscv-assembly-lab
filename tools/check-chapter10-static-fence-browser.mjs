// Copyright © 2026 Christopher Snow
// Actual ordinary static source, read-only linked instructions, no executable-memory mutation.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4699",out=process.env.ARTIFACTS;
const src=new URL("../content/chapter-10/fence-i-local/",import.meta.url);
const starter=await readFile(new URL("lesson.s",src),"utf8"),linker=await readFile(new URL("lab.ld",src),"utf8");
const authored=JSON.parse(await readFile(new URL("../content/chapter-10/fence-i-local.json",import.meta.url),"utf8"));
const sha=x=>createHash("sha256").update(x).digest("hex");
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
const id=(p,k)=>p.locator("#"+k),field=(p,k)=>id(p,"static-fence-"+k),live=(p,k)=>p.locator('[data-live-step="'+k+'"]'),wait=(p,n)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
async function open(w=360,h=800,theme="light",route=true){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.stack??e.message));if(route)await p.goto(base+"/lessons/fence-i-local/");return[p,c];
}
async function geometry(p,tag,initial=false){
 const g=await p.evaluate(()=>{const r=e=>{const v=e.getBoundingClientRect();return{top:v.top,bottom:v.bottom,left:v.left,right:v.right}};const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{if(e.closest("[hidden]"))return [];const v=document.createRange();v.selectNodeContents(e);return [...v.getClientRects()].map(x=>({top:x.top,bottom:x.bottom,left:x.left,right:x.right}));});const primary=document.querySelector(".build-toolbar .primary");return{run:r(document.querySelector("#run")),debug:r(document.querySelector("#debug")),editor:r(document.querySelector("#source-editor")),w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,action:r(primary),rows};});
 assert.equal(g.overflow,0);for(const r of [g.action,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));if(initial){assert.equal(g.scroll,0);assert.equal(g.run.top,g.debug.top);assert.ok(g.run.top-g.editor.bottom<12);}
 console.log("GEOMETRY",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
async function run(p,v,tag,geo=false){
 await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(n=>document.querySelector('[data-live-step="destination"]').textContent==="Actual s0 7 · s1 "+n,String(v),{timeout:60000});
 assert.equal(await live(p,"last").textContent(),"Linked FENCE.I (not a trace)");
 assert.equal(await id(p,"continue").isHidden(),true);assert.equal(await id(p,"step").isDisabled(),true);
 assert.match(await field(p,"first").textContent(),/Linked first at .*addi.*7/);assert.match(await field(p,"second").textContent(),new RegExp("Linked second at .*addi.*"+v+"\\b"));assert.match(await field(p,"fence").textContent(),/Linked fence at .*fence\.i/);assert.match(await field(p,"identity").textContent(),/Current linked ELF SHA-256 [0-9a-f]{64} · project SHA-256 [0-9a-f]{64}/);
 assert.equal(await id(p,"project-hart-count").inputValue(),"1");
 const records=async name=>JSON.parse((await id(p,name).textContent()).split("Full records")[1].trim());
 const artifact=await records("project-linked-records"),assembly=await records("project-assembly-records");
 assert.match(await field(p,"identity").textContent(),new RegExp(artifact.sha256));
 assert.deepEqual(assembly.files,[{name:"lesson.s",sha256:sha(variant(v))},{name:"lab.ld",sha256:sha(linker)}]);
 console.log("STATIC_ACTUAL",tag,await field(p,"registers").textContent(),await field(p,"first").textContent(),await field(p,"fence").textContent(),await field(p,"second").textContent(),await field(p,"identity").textContent());
 if(geo)await geometry(p,tag);
}
const clear=async p=>{assert.equal(await field(p,"detail").isHidden(),true);assert.equal(await id(p,"chapter-live-step").isHidden(),true)};
const stop=async p=>{await id(p,"stop").click();await wait(p,"Stopped");await clear(p)};
const variant=v=>starter.replace("addi a0,x0,9","addi a0,x0,"+v);
try{
 if(!process.env.RESUME_ONLY){
 for(const [w,h] of [[360,800],[768,900],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
  const [p,c]=await open(w,h,theme);assert.equal(await id(p,"source").inputValue(),starter);
  const copy=p.locator("main .lesson-explanation").getByText(authored.before[0],{exact:true});assert.equal(await copy.count(),1);assert.equal(await copy.isVisible(),true);
  assert.match(await p.locator(".static-fence-concept").textContent(),/Conceptual, not a measured cache model.*Data stores visible to this hart.*FENCE.I → subsequent local instruction fetch/s);
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);assert.equal(await id(p,"project-assemble").isHidden(),true);assert.equal(await id(p,"project-link").isHidden(),true);await geometry(p,"initial-"+w+"-"+theme,true);
  await run(p,9,"starter-"+w+"-"+theme,true);
  if(w===360){await p.locator(".static-fence-concept").scrollIntoViewIfNeeded();assert.equal(await p.locator(".static-fence-concept").isVisible(),true);if(out)await p.screenshot({path:out+"/concept-"+theme+".png"});await p.getByRole("link",{name:"Actual linked instructions",exact:true}).click();assert.equal(await field(p,"detail").getAttribute("open"),"");assert.equal(await field(p,"trace").isVisible(),true);if(out)await p.screenshot({path:out+"/detail-"+theme+".png"});}
  await stop(p);await c.close();
 }
 }
 const [p,c]=await open(360,800,"dark");
 if(!process.env.RESUME_ONLY){
 for(const v of [5,-1]){
  await p.locator(".cm-content").fill(variant(v));await run(p,v,"fresh-"+v,true);
  const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
  await p.getByRole("link",{name:"Actual linked instructions",exact:true}).click();
  const expectedHash=(await field(p,"identity").textContent()).match(/ELF SHA-256 ([0-9a-f]{64})/)[1];
  const elfPending=p.waitForEvent("download");await id(p,"download-elf").click();assert.equal(sha(await readFile(await(await elfPending).path())),expectedHash);
  const pending=p.waitForEvent("download");await id(p,"download").click();const path=await(await pending).path(),parsed=await readProjectArchive(new Blob([await readFile(path)]),selected);
  assert.equal(parsed.files["lesson.s"],variant(v));assert.equal(parsed.files["lab.ld"],linker);assert.deepEqual(parsed.buildOptions,selected.buildOptions);
  await id(p,"project-import-input").setInputFiles(path);await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));await clear(p);
  await run(p,v,"archive-"+v);await stop(p);
 }
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),starter);
 }
 await id(p,"debug").click();await wait(p,"Paused");
 for(let i=0;i<5;i++){await id(p,"step").click();await wait(p,"Paused");}
 assert.equal(await live(p,"last").textContent(),"Actual Step executed FENCE.I");assert.match(await field(p,"trace").textContent(),/Actual Step executed linked FENCE.I from .* to /);await geometry(p,"actual-step");
 console.log("ACTUAL_FENCE_STEP",await field(p,"trace").textContent());
 await id(p,"continue").click();await p.waitForFunction(()=>document.querySelector('[data-live-step="destination"]').textContent==="Actual s0 7 · s1 9",null,{timeout:60000});await wait(p,"Paused");await stop(p);
 await run(p,9,"before-edit");await p.locator(".cm-content").fill(variant(5));await clear(p);await run(p,5,"fresh-after-edit");await stop(p);await c.close();
 const [o,oc]=await open(360,800,"dark",false);await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 await o.goto(base+"/lessons/fence-i-local/");await o.locator(".cm-content").fill(variant(-1));await run(o,-1,"offline-fresh",true);await stop(o);await oc.close();
 assert.deepEqual(errors,[]);console.log("STATIC_FENCE_POSITIVE_PASS");
}finally{await browser.close();}
