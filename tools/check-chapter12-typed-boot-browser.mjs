// Copyright © 2026 Christopher Snow
// Scoped positive ordinary direct entry and visible UART text, no fault/timer/privileged trace.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4702",out=process.env.ARTIFACTS;
const folder=new URL("../content/chapter-12/boot-print/",import.meta.url),starter=await readFile(new URL("lesson.s",folder),"utf8"),script=await readFile(new URL("lab.ld",folder),"utf8");
const sha=x=>createHash("sha256").update(x).digest("hex");
if(out)await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
const id=(p,k)=>p.locator("#"+k),live=(p,k)=>p.locator('[data-live-step="'+k+'"]'),wait=(p,n)=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,n,{timeout:60000});
async function open(theme="light",route=true,w=360,h=800){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await c.newPage();
 p.on("pageerror",e=>errors.push(e.stack??e.message));if(route)await p.goto(base+"/lessons/boot-print/");return[p,c];
}
async function geometry(p,tag,initial=false){
 const g=await p.evaluate(()=>{const r=e=>{const v=e.getBoundingClientRect();return{top:v.top,bottom:v.bottom,left:v.left,right:v.right}};const rows=[...document.querySelectorAll("#chapter-live-step [data-live-step]:not([hidden])")].flatMap(e=>{if(e.closest("[hidden]"))return [];const v=document.createRange();v.selectNodeContents(e);return [...v.getClientRects()].map(x=>({top:x.top,bottom:x.bottom,left:x.left,right:x.right}));});return{w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,scroll:scrollY,run:r(document.querySelector("#run")),debug:r(document.querySelector("#debug")),editor:r(document.querySelector("#source-editor")),uart:document.querySelector("#chapter-live-step").hidden?null:r(document.querySelector('#chapter-live-step [data-live-step="destination"]')),notice:r(document.querySelector(".reference-first-action")),rows};});
 assert.equal(g.overflow,0);for(const r of [g.run,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));if(initial){assert.equal(g.scroll,0);assert.equal(g.run.top,g.debug.top);assert.ok(g.run.top-g.editor.bottom<12);if(process.env.BOOT_MATRIX_ONLY==="1")assert.ok(g.notice.top>=0&&g.notice.bottom<=g.h);}if(process.env.BOOT_MATRIX_ONLY==="1"){assert.ok(g.editor.top>=0&&g.editor.bottom<=g.h&&g.editor.left>=0&&g.editor.right<=g.w,tag+" editor "+JSON.stringify(g));assert.ok(g.run.top-g.editor.bottom>=0&&g.run.top-g.editor.bottom<12,tag+" adjacent "+JSON.stringify(g));if(!initial){assert.ok(g.uart&&g.uart.top>=0&&g.uart.bottom<=g.h&&g.uart.left>=0&&g.uart.right<=g.w,tag+" UART "+JSON.stringify(g));}}
 console.log("GEOMETRY",tag,JSON.stringify(g));if(out)await p.screenshot({path:out+"/"+tag+".png"});
}
const variant=text=>starter.replace(/^msg:.*$/m,"msg: "+text);
async function run(p,src,expected,tag,geo=false){
 await id(p,"run").click();await wait(p,"Paused");await p.waitForFunction(()=>document.querySelector("#boot-registers").textContent.includes("sp mod 16 0")&&!document.querySelector("#boot-registers").hidden,null,{timeout:60000});
 assert.match(await id(p,"boot-entry").textContent(),/Actual direct ELF entry 0x0000000080000000/);
 const regs=await id(p,"boot-registers").textContent(),m=regs.match(/s0 (0x\w+) · s1 (0x\w+) · sp (0x\w+)/);assert.ok(m);assert.equal(m[1],m[2]);assert.equal(BigInt(m[3])%16n,0n);
 const actual=await id(p,"project-uart").textContent();assert.ok(expected.startsWith(actual));assert.match(await id(p,"baremetal-result").textContent(),new RegExp("Actual UART so far: "+actual.length+" "+(actual.length===1?"byte":"bytes")));
 const records=async name=>JSON.parse((await id(p,name).textContent()).split("Full records")[1].trim());
 const elf=await records("project-linked-records"),assembly=await records("project-assembly-records");
 assert.match(await id(p,"boot-identity").textContent(),new RegExp(elf.sha256));assert.deepEqual(assembly.files,[{name:"lesson.s",sha256:sha(src)},{name:"lab.ld",sha256:sha(script)}]);
 assert.equal(await id(p,"project-hart-count").inputValue(),"1");assert.equal(await id(p,"boot-park").isHidden(),true);
 console.log("CHECKPOINT",tag,regs,JSON.stringify(actual),await id(p,"boot-identity").textContent());if(geo)await geometry(p,"pause-"+tag);return elf.sha256;
}
async function finish(p,expected,tag,geo=false){
 await id(p,"continue").click();await wait(p,"Finished");await p.waitForFunction(()=>!document.querySelector("#boot-park").hidden,null,{timeout:60000});
 assert.equal(await id(p,"project-uart").textContent(),expected);assert.match(await id(p,"baremetal-result").textContent(),new RegExp("Actual final UART: "+expected.length+" "+(expected.length===1?"byte":"bytes")));assert.equal(await id(p,"boot-registers").isHidden(),true);
 assert.match(await id(p,"boot-park").textContent(),/Actual park .* bounded 1000 cycles, not physical timing or OS exit/);
 assert.equal(await id(p,"project-assemble").isHidden(),true);assert.equal(await id(p,"project-link").isHidden(),true);
 console.log("FINAL",tag,JSON.stringify(expected),await id(p,"boot-park").textContent());if(geo)await geometry(p,"final-"+tag);
}
const clear=async p=>{assert.equal(await id(p,"project-uart").isHidden(),true);assert.equal(await id(p,"chapter-live-step").isHidden(),true)};
const edit=async(p,s)=>{await p.locator(".cm-content").fill(s);await clear(p)};
try{
 if(process.env.BOOT_MATRIX_ONLY==="1"){
  const edited=variant('.ascii "A\\n"');
  for(const [width,height] of [[360,800],[768,1024],[1024,900],[1440,1000]])for(const theme of ["light","dark"]){
   const tag=width+"-"+theme;if(process.env.BOOT_MATRIX_CASE&&process.env.BOOT_MATRIX_CASE!==tag)continue;
   const [p,c]=await open(theme,true,width,height);
   await p.waitForFunction(()=>!document.querySelector("#run").disabled);assert.equal(await p.locator("html").getAttribute("data-theme"),theme);
   await edit(p,edited);assert.equal(await id(p,"source").inputValue(),edited);
   await p.locator(".cm-content").press("Control+Home");
   await p.evaluate(()=>{window.scrollTo(0,0);});await p.waitForFunction(()=>window.scrollY===0);
   const notice=p.locator(".reference-first-action");assert.match(await notice.textContent(),/Run supports message edits here; other edits can be built\/exported/);
   assert.ok(await notice.isVisible());assert.equal(await id(p,"project-link").isHidden(),true);
   await geometry(p,"initial-"+tag,true);
   if(process.env.BOOT_MATRIX_INITIAL_ONLY==="1"){await c.close();continue;}
   await run(p,edited,"A\n",tag,true);await finish(p,"A\n",tag,true);
   if(width===1440&&theme==="dark"){
    // The sole other edit is an ordinary inert assembly comment. It is not
    // authorized for Run, but may produce a real current build-only ELF.
    const benign=edited+"\n# A message source note.\n";await edit(p,benign);
    await id(p,"run").click();await wait(p,"Error");
    const diagnostic=id(p,"diagnostic-lines");await diagnostic.waitFor({state:"visible"});
    assert.match(await diagnostic.textContent(),/supported ordinary message; other edits may be assembled or linked only/);
    assert.equal(await id(p,"source").inputValue(),benign);await clear(p);
    console.log("BENIGN BUILD-ONLY DIAGNOSTIC",await diagnostic.textContent());
    if(out)await p.screenshot({path:out+"/build-only-diagnostic.png"});
    if(await id(p,"project-link").isHidden())await id(p,"workspace-tools-toggle").click();
    await id(p,"project-link").click();await wait(p,"Linked");
    assert.match(await id(p,"project-build-summary").textContent(),/linked ELF/);await clear(p);
    const records=JSON.parse((await id(p,"project-assembly-records").textContent()).split("Full records")[1].trim());
    assert.deepEqual(records.files,[{name:"lesson.s",sha256:sha(benign)},{name:"lab.ld",sha256:sha(script)}]);
    const elf=JSON.parse((await id(p,"project-linked-records").textContent()).split("Full records")[1].trim());
    console.log("BENIGN CURRENT LINK ONLY",await id(p,"project-build-summary").textContent(),elf.sha256,records.files);
    if(out)await p.screenshot({path:out+"/build-only-linked.png"});
    if(await id(p,"workspace-tools-dock").isVisible())await id(p,"workspace-tools-toggle").click();
    await edit(p,edited);await run(p,edited,"A\n","recovery",true);await finish(p,"A\n","recovery",true);
   }
   await c.close();
  }
  assert.deepEqual(errors,[]);console.log(process.env.BOOT_MATRIX_INITIAL_ONLY==="1"?"TYPED_BOOT_EDITED_INITIAL_CAPTURES_PASS":"TYPED_BOOT_EDITED_MATRIX_PASS");
 }else{
 for(const theme of ["light","dark"]){
  const [p,c]=await open(theme);assert.equal(await id(p,"source").inputValue(),starter);
  const localCopy=p.locator("main .lesson-explanation");assert.match(await localCopy.textContent(),/browser loads the ELF and starts at its entry/);
  assert.match(await id(p,"boot-target-detail").textContent(),/different target.*historical actual boot and UART evidence/);
  await p.waitForFunction(()=>!document.querySelector("#run").disabled);assert.equal(await id(p,"project-assemble").isHidden(),true);assert.equal(await id(p,"project-link").isHidden(),true);await geometry(p,"initial-"+theme,true);
  await run(p,starter,"Hello, UART!\n",theme,true);await finish(p,"Hello, UART!\n",theme,true);await c.close();
 }
 const [p,c]=await open("dark",true,1440,1000);
 for(const [message,expected,tag] of [['.ascii "A\\n"',"A\n","A"],['.ascii ""',"","empty"],['.ascii "RV64\\n"',"RV64\n","RV64"],['.byte 0x41,0x0a',"A\n","byte"]]){
  const source=variant(message);await edit(p,source);const hash=await run(p,source,expected,tag);
  if(tag==="A"){
   const selected=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);
   const elfPending=p.waitForEvent("download");await id(p,"download-elf").click();assert.equal(sha(await readFile(await(await elfPending).path())),hash);
   const pending=p.waitForEvent("download");await id(p,"download").click();const file=await(await pending).path(),parsed=await readProjectArchive(new Blob([await readFile(file)]),selected);
   assert.equal(parsed.files["lesson.s"],source);assert.equal(parsed.files["lab.ld"],script);assert.deepEqual(parsed.buildOptions,selected.buildOptions);
   await id(p,"project-import-input").setInputFiles(file);await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));await clear(p);await run(p,source,expected,"archive-replay");
  }
  await finish(p,expected,tag);
 }
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),starter);await run(p,starter,"Hello, UART!\n","stop");await id(p,"stop").click();await wait(p,"Stopped");await clear(p);
 await run(p,starter,"Hello, UART!\n","before-edit");const edited=variant('.ascii "A\\n"');await edit(p,edited);await run(p,edited,"A\n","fresh-after-edit");await finish(p,"A\n","fresh-after-edit");await c.close();
 const [o,oc]=await open("dark",false);await o.goto(base+"/");await id(o,"app-status-open").click();await id(o,"download-update").click();
 await o.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});await oc.setOffline(true);
 await o.goto(base+"/lessons/boot-print/");await edit(o,edited);await run(o,edited,"A\n","offline",true);await finish(o,"A\n","offline",true);await oc.close();
 assert.deepEqual(errors,[]);console.log("TYPED_BOOT_POSITIVE_PASS");
 }
}finally{await browser.close();}
