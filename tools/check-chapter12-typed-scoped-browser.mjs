// Copyright © 2026 Christopher Snow
// Ordinary positive scoped current observations, never diagnostic execution.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4710",out=process.env.ARTIFACTS,sha=x=>createHash("sha256").update(x).digest("hex");
const read=(route,file="lesson.s")=>readFile(new URL("../content/chapter-12/"+route+"/"+file,import.meta.url),"utf8");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
if(out)await mkdir(out,{recursive:true});
const id=(p,n)=>p.locator("#"+n),wait=(p,n)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
async function open(theme="light",w=360,h=800){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();p.on("pageerror",e=>errors.push(e.message));return[p,c];
}
async function geometry(p,tag,initial=false){
 const g=await p.evaluate(()=>{const box=r=>({top:r.top,bottom:r.bottom,left:r.left,right:r.right}),r=s=>box(document.querySelector(s).getBoundingClientRect());const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{if(e.closest("[hidden]"))return [];const range=document.createRange();range.selectNodeContents(e);return [...range.getClientRects()].map(box);});return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,run:r("#run"),debug:r("#debug"),editor:r("#source-editor"),rows};});
 assert.equal(g.overflow,0);for(const r of [g.run,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));if(initial){assert.equal(g.scroll,0);assert.equal(g.run.top,g.debug.top);assert.ok(g.run.top-g.editor.bottom<12);}
 console.log("GEOMETRY",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
async function navigate(p,route,tag){
 await p.goto(base+"/lessons/"+route+"/");await p.waitForFunction(()=>!document.querySelector("#run").disabled);assert.equal(await id(p,"source").inputValue(),await read(route));assert.equal(await id(p,"project-assemble").isHidden(),true);await geometry(p,tag,true);
}
async function edit(p,s){await p.locator(".cm-content").fill(s);assert.equal(await id(p,"typed-current-result").isHidden(),true);}
async function run(p,src,ld,tag,expected){
 await id(p,"run").click();await wait(p,"Paused");await id(p,"typed-current-result").waitFor({state:"visible",timeout:60000});
 assert.match(await id(p,"typed-current-result").textContent(),expected);
 const records=n=>id(p,n).textContent().then(x=>JSON.parse(x.split("Full records")[1].trim()));
 const obj=await records("project-assembly-records"),elf=await records("project-linked-records");
 assert.deepEqual(obj.files,[{name:"lesson.s",sha256:sha(src)},{name:"lab.ld",sha256:sha(ld)}]);
 assert.match(await id(p,"typed-current-identity").textContent(),new RegExp(elf.sha256));
 console.log("ACTUAL",tag,await id(p,"typed-current-result").textContent(),await id(p,"typed-current-rows").allTextContents(),await id(p,"typed-current-identity").textContent());
 await geometry(p,tag);return elf.sha256;
}
async function finish(p,tag,held=false){
 if(held){assert.equal(await id(p,"continue").isHidden(),true);assert.equal(await id(p,"step").isDisabled(),true);await id(p,"stop").click();await wait(p,"Stopped");assert.equal(await id(p,"typed-current-result").isHidden(),true);}
 else{await id(p,"continue").click();await wait(p,"Finished");await id(p,"typed-current-result").waitFor({state:"visible"});console.log("PARK",tag,await id(p,"typed-current-result").textContent(),await id(p,"typed-current-rows").textContent());}
}
async function exportCurrent(p,src,ld,elf){
 if(await id(p,"download").isHidden())await id(p,"workspace-tools-toggle").click();
 const cfg=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
 let pending=p.waitForEvent("download");await id(p,"download").click();let file=await(await pending).path();const parsed=await readProjectArchive(new Blob([await readFile(file)]),cfg);
 assert.equal(parsed.files["lesson.s"],src);assert.equal(parsed.files["lab.ld"],ld);assert.deepEqual(parsed.buildOptions,cfg.buildOptions);
 pending=p.waitForEvent("download");await id(p,"download-elf").click();assert.equal(sha(await readFile(await(await pending).path())),elf);
 if(await id(p,"workspace-tools-dock").isVisible())await id(p,"workspace-tools-toggle").click();
}
try{
 if(process.env.TRAP_REVIEW_ONLY==="1"){
  const route="trap-save-restore",src=await read(route),ld=await read(route,"lab.ld");
  const fresh=src.replace("li t0,0x1234","li t0,7").replace("li t1,0x5678","li t1,9");
  for(const [w,h,theme,edited] of [[360,800,"light",false],[360,800,"dark",true],[1440,1000,"light",false],[1440,1000,"dark",true]]){
   const [p,c]=await open(theme,w,h),tag="review-"+w+"-"+theme;
   await navigate(p,route,"initial-"+tag);
   const action=p.locator(".reference-first-action");
   assert.match(await action.textContent(),/sentinel li lines just before enabling mstatus.*not earlier MMIO.*7\/9.*−1\/0.*predict equal/);
   const concept=id(p,"typed-trap-concept"),frame=concept.locator("dl");
   assert.equal(await concept.isVisible(),true);assert.match(await concept.textContent(),/Conceptual.*not actual memory/);
   assert.deepEqual(await frame.locator("dt").allTextContents(),["sp+0","sp+8","sp+16","sp+24"]);
   assert.deepEqual(await frame.locator("dd").allTextContents(),["t0","t1","t2","t3"]);
   assert.match(await concept.textContent(),/32 bytes.*sp is restored/);
   assert.match(await concept.textContent(),/mtvec.*mepc.*mcause.*mret.*high bit and code 7.*reloads the saved t2=8/);
   await concept.scrollIntoViewIfNeeded();
   if(out)await p.screenshot({path:out+"/concept-"+tag+".png"});
   if(edited)await edit(p,fresh);await p.locator(".cm-content").press("Control+Home");await p.evaluate(()=>scrollTo(0,0));
   await run(p,edited?fresh:src,ld,tag,edited?/Actual entries 1.*t0 0x7 → 0x7 · t1 0x9 → 0x9/:/Actual entries 1.*t0 0x1234 → 0x1234 · t1 0x5678 → 0x5678/);
   await p.getByRole("link",{name:"Detailed current observations"}).click();
   assert.equal(await id(p,"typed-current-details").getAttribute("open"),"");
   const rows=await id(p,"typed-current-rows").allTextContents();
   assert.ok(rows.some(x=>/Actual t2 \(sp\+16\): incoming 0x8 · saved 0x8 → resumed 0x8 · pre-return 0x8/.test(x)),JSON.stringify(rows));
   assert.ok(rows.some(x=>/Actual interrupted PC \(mepc\) (0x[0-9a-f]+) → resumed PC \1 \(equal\)/.test(x)),JSON.stringify(rows));
   assert.ok(rows.some(x=>/Actual SP: incoming (0x[0-9a-f]+).*→ resumed \1 \(restored\)/.test(x)),JSON.stringify(rows));
   assert.ok(rows.some(x=>/captured cause 0x8000000000000007 \(machine timer interrupt\)/.test(x)));
   assert.ok(rows.some(x=>/literal s1 0x8000000000000007.*compare readback 0xffffffffffffffff/.test(x)));
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
   if(out)await p.screenshot({path:out+"/detail-"+tag+".png"});
   if(w===360&&theme==="light"){
    await edit(p,fresh);assert.equal(await id(p,"typed-current-details").isHidden(),true);assert.equal(await id(p,"typed-current-rows").textContent(),"");assert.equal(await concept.isVisible(),true);
    await p.locator(".cm-content").press("Control+Home");await p.evaluate(()=>scrollTo(0,0));await run(p,fresh,ld,"review-stale-fresh",/Actual entries 1.*t0 0x7 → 0x7 · t1 0x9 → 0x9/);
   }
   await id(p,"stop").click();await wait(p,"Stopped");assert.equal(await id(p,"typed-current-result").isHidden(),true);assert.equal(await id(p,"typed-current-details").isHidden(),true);assert.equal(await id(p,"typed-current-rows").textContent(),"");assert.equal(await concept.isVisible(),true);
   await c.close();
  }
  assert.deepEqual(errors,[]);console.log("TYPED_TRAP_CORRECTED_REVIEW_PASS");
 }else if(process.env.TRAP_MATRIX_ONLY==="1"){
  const route="trap-save-restore",src=await read(route),ld=await read(route,"lab.ld");
  for(const [w,h] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
   const [p,c]=await open(theme,w,h),tag="trap-"+w+"-"+theme;
   await navigate(p,route,"initial-"+tag);await run(p,src,ld,tag,/Actual entries 1 · s1 0x8000000000000007.*t0 0x1234 → 0x1234 · t1 0x5678 → 0x5678/);
   await p.getByRole("link",{name:"Detailed current observations"}).click();assert.equal(await id(p,"typed-current-details").getAttribute("open"),"");
   assert.match(await id(p,"typed-current-rows").textContent(),/Actual handler PC .*saved frame PC .*Actual pre-return PC .*Actual interrupted PC .*resumed PC/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
   if(out)await p.screenshot({path:out+"/detail-"+tag+".png"});
   await finish(p,tag);await c.close();
  }
  assert.deepEqual(errors,[]);console.log("TYPED_TRAP_MATRIX_PASS");
 }else{
 const cases=[
  ["startup-storage",s=>s.replace("0x1122334455667788","-1"),x=>x,/Actual run_data 0xffffffffffffffff.*zero_data 0x0000000000000000/],
  ["linker-placement",s=>s.replace("0x123456789abcdef0","-1"),x=>x.replace(".data : { *(.data*) }",".data : { . = ALIGN(64); *(.data*) }"),/Actual marker 0xffffffffffffffff.*scratch 0xffffffffffffffff/],
  ["mmio-poll",s=>s.replace("li a0,65","li a0,66"),x=>x,/Actual store bytes 66, 10.*UART so far: /],
  ["timer-compare",s=>s.replace(".equ DELTA,10000",".equ DELTA,100"),x=>x,/s0 \d+ · s1 \d+ · s2 \d+ · compare 0x/],
  ["trap-save-restore",s=>s.replace("li t0,0x1234","li t0,7").replace("li t1,0x5678","li t1,9"),x=>x,/Actual entries 1 · s1 0x8000000000000007.*t0 0x7 → 0x7 · t1 0x9 → 0x9/]
 ];
 for(const theme of ["light","dark"]){
  const [p,c]=await open(theme);
  for(const [route,change,linker,expected] of cases){
   if(process.env.SCOPED_CASE_ONLY&&process.env.SCOPED_CASE_ONLY!==route)continue;
   const tag=route+"-"+theme;await navigate(p,route,"initial-"+tag);
   const src=change(await read(route)),ld=linker(await read(route,"lab.ld"));await edit(p,src);
   if(ld!==await read(route,"lab.ld")){await id(p,"project-file-picker").selectOption("lab.ld");await edit(p,ld);}
   await p.locator(".cm-content").press("Control+Home");await p.evaluate(()=>scrollTo(0,0));
   const elf=await run(p,src,ld,tag,expected);
   const details=await id(p,"typed-current-rows").textContent();
   if(route==="startup-storage")assert.match(details,/run_data \.bss.*actual entry 0x0000000000000000.*→ result 0xffffffffffffffff/);
   if(route==="linker-placement"){const m=details.match(/marker \.data · (0x[0-9a-f]+)/);assert.ok(m&&BigInt(m[1])%64n===0n);}
   if(route==="mmio-poll"){assert.match(details,/actual loaded sample.*mask 0x20.*actual taken.*executed store byte 66/);if(process.env.SCOPED_CASE_ONLY){await p.getByRole("link",{name:"Detailed current observations"}).click();assert.equal(await id(p,"typed-current-details").getAttribute("open"),"");if(out)await p.screenshot({path:out+"/detail-"+tag+".png"});}}
   if(route==="timer-compare")assert.match(details,/Actual s1−s0 100; selected DELTA 100; actual s2≥s1: true/);
   if(route==="trap-save-restore")assert.match(details,/Actual t0 \(sp\+0\): incoming 0x7 · saved 0x7 → resumed 0x7.*Actual t1 \(sp\+8\): incoming 0x9 · saved 0x9 → resumed 0x9.*Actual t2 \(sp\+16\): incoming 0x8 · saved 0x8 → resumed 0x8.*resumed PC/);

   if(theme==="dark"&&["linker-placement","trap-save-restore"].includes(route))await exportCurrent(p,src,ld,elf);
   await finish(p,tag,route==="linker-placement");
   if(route==="mmio-poll")assert.equal(await id(p,"typed-current-uart").textContent(),"B\n");
   if(["timer-compare","trap-save-restore"].includes(route))assert.match(await id(p,"typed-current-result").textContent(),/compare readback 0xffffffffffffffff/);
  }
  await c.close();
 }
 if(!process.env.SCOPED_CASE_ONLY){
 const [p,c]=await open("dark",1440,1000);await navigate(p,"startup-storage","scope-gate");
 const src=await read("startup-storage"),ld=await read("startup-storage","lab.ld");
 await edit(p,src+"\n# ordinary source note\n");await id(p,"run").click();await wait(p,"Error");assert.equal(await id(p,"typed-current-result").isHidden(),true);assert.match(await id(p,"diagnostic-lines").textContent(),/other edits may be assembled or linked only/i);
 if(await id(p,"project-link").isHidden())await id(p,"workspace-tools-toggle").click();
 await id(p,"project-link").click();await wait(p,"Linked");assert.equal(await id(p,"typed-current-result").isHidden(),true);
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),src);await run(p,src,ld,"restored-startup",/Actual run_data 0x1122334455667788/);await id(p,"stop").click();await wait(p,"Stopped");assert.equal(await id(p,"typed-current-result").isHidden(),true);await c.close();
 const [o,oc]=await open("dark");await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 await navigate(o,"trap-save-restore","offline-initial-trap");const t=await read("trap-save-restore"),tl=await read("trap-save-restore","lab.ld");const fresh=t.replace("li t0,0x1234","li t0,-1").replace("li t1,0x5678","li t1,0");await edit(o,fresh);await run(o,fresh,tl,"offline-trap",/Actual entries 1.*t0 0xffffffffffffffff → 0xffffffffffffffff · t1 0x0 → 0x0/);await finish(o,"offline-trap");await oc.close();
 }
 assert.deepEqual(errors,[]);console.log("TYPED_XII_SCOPED_PASS");
 }
}finally{await browser.close();}
