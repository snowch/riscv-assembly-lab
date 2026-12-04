import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "./approved/site/course/project-workspace.js";
const base="https://snowch.github.io/riscv-assembly-lab",root=new URL(".",import.meta.url).pathname;
const release=process.env.EXPECTED_RELEASE;assert.match(release??"",/^[0-9a-f]{64}$/,"Set release ID independently from exact successful main hosted logs.");
const manifest=JSON.parse(execFileSync("curl",["-fsSL","--max-time","30",base+"/release.json"]));
assert.deepEqual([manifest.commit,manifest.id,manifest.files.length],["91c902a779f1a684f94f8b1e29a2bddf5f76b51b",release,502]);
const catalogue=JSON.parse(await readFile(root+"expected-catalogue.json")),ids=catalogue.map(x=>x.id),read=path=>readFile(root+"approved/"+path,"utf8"),sha=x=>createHash("sha256").update(x).digest("hex");
const b=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage"]}),errors=[];
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:process.env.OFFLINE?"dark":"light"}]}]}}),p=await c.newPage(),id=k=>p.locator("#"+k),wait=s=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,s,{timeout:60000}),shot=tag=>p.screenshot({path:root+tag+".png"});
p.on("pageerror",e=>errors.push(e.message));
const nav=()=>p.getByRole("navigation",{name:"Lesson navigation"}),next=()=>nav().getByRole("link",{name:/Next lesson/});
async function tools(tab){if((await id("workspace-tools-toggle").getAttribute("aria-expanded"))!=="true")await id("workspace-tools-toggle").click();if(tab)await id("tab-"+tab).click();}
async function fill(code){await p.locator(".source-code-editor .cm-content").fill(code);assert.equal(await id("source").inputValue(),code);}
async function route(slug){
 assert.ok(ids.includes(slug));await p.goto(base+"/lessons/"+slug+"/");assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);console.log("ROUTE",slug);
}
async function download(tag,btn="download"){
 const pending=p.waitForEvent("download");await id(btn).click();const d=await pending,bytes=await readFile(await d.path());await writeFile(root+tag,bytes);console.log("ACTUAL_DOWNLOAD",tag,d.suggestedFilename(),sha(bytes),bytes.length);return bytes;
}
async function sourceDownload(tag,expected){if(await id("download").isHidden())await tools("program");assert.equal((await download(tag)).toString(),expected);}
async function hello(tag,{baseline=false,throughHome=false}={}){
 if(throughHome){await p.goto(base+"/");assert.match(await id("course-progress").textContent(),/109 lessons · 0 marked complete.*Optional Chapter XIII: 9 lessons · 0 marked complete/);await p.getByRole("link",{name:/Start the course/}).click();assert.ok(p.url().endsWith("/lessons/hello-world/"));}else await route("hello-world");
 await p.waitForFunction(()=>!document.querySelector("#run").disabled);const starter=await id("source").inputValue();assert.match(starter,/Hello, RISC-V!/);
 if(baseline){await id("run").click();await wait("Finished");assert.match(await id("console").textContent(),/Hello, RISC-V!/);console.log("ACTUAL_HELLO_STARTER",await id("console").textContent());}
 const fresh=starter.replace("Hello, RISC-V!","Assembly works!");await fill(fresh);await id("run").click();await wait("Finished");
 assert.match(await id("console").textContent(),/Assembly works!/);console.log("ACTUAL_HELLO_PRACTICAL_EDIT",tag,await id("console").textContent());await shot("hello-"+tag);
 await p.waitForFunction(()=>document.querySelector("#opening-check-status").textContent.includes("Practical check complete"));
 await sourceDownload("hello-"+tag+".s",fresh);await p.reload();await p.waitForFunction(()=>!document.querySelector("#run").disabled);assert.equal(await id("source").inputValue(),fresh);
 await id("course-toggle").press("Enter");await p.locator('#course-navigation [data-completion="hello-world"]').waitFor({state:"visible"});assert.equal(await p.locator("#course-navigation .course-menu-legacy").count(),0);assert.equal(await p.locator("#course-navigation [data-completion]").count(),118);await id("course-toggle").press("Escape");
 await next().click();assert.ok(p.url().endsWith("/lessons/meet-the-machine/"));assert.match(await id("source").inputValue(),/\.globl _start/);console.log("NAVIGATION_COMPLETION_DRAFT_RELOAD",tag);
 await nav().getByRole("link",{name:/Previous lesson/}).click();assert.equal(await id("source").inputValue(),fresh);console.log("CURRENT_RETURN_DRAFT",tag);
}
async function record(tag,scale,want){
 await p.goto(base+"/playground/#optional-record-transfer");await id("optional-record-transfer").waitFor({state:"visible"});await id("open-record-transfer").click();
 const starter=await read("content/final-transfer/record-transfer.s");assert.equal(await id("source").inputValue(),starter);
 const code=starter.replace(/li t2, 10/,"li t2, "+scale);if(code!==starter)await fill(code);
 const lines=code.split("\n"),label=lines.findIndex(x=>x.trim()==="inspect_result:"),line=lines.findIndex((x,i)=>i>label&&x.trim()&&!x.trim().startsWith("#"))+1;
 assert.ok(label>=0&&line>label+1);await tools("debugger");
 const list=p.locator("#debug-breakpoints li");assert.equal(await list.count(),0);
 await p.getByRole("spinbutton",{name:"Assembly line"}).fill(String(line));await p.getByRole("button",{name:"Toggle breakpoint"}).click();
 assert.equal(await list.count(),1);assert.match(await list.textContent(),new RegExp("Line "+line+" ·"));assert.equal(await p.getByRole("button",{name:"Remove line "+line,exact:true}).isVisible(),true);
 await id("debug").click();await wait("Paused");const linked=p.locator("#debug-breakpoints li span");
 const address=(await linked.textContent()).match(/0x[0-9a-f]+/i)?.[0],loc=await id("step-location").textContent(),pc=loc.match(/PC (0x[0-9a-f]+)/i)?.[1];assert.ok(address&&pc);assert.match(loc,new RegExp("source line "+line));assert.equal(BigInt(address),BigInt(pc));console.log("ACTUAL_LINKED_BREAKPOINT",line,address,pc);
 await tools("registers");assert.equal(await id("a0-decimal").textContent(),String(want));console.log("ACTUAL_OPTIONAL_RECORD",tag,"literal a0",await id("a0-decimal").textContent(),"source SHA",sha(code));await shot("record-"+tag);
 await id("continue").click();await wait("Finished");await sourceDownload("record-"+tag+".s",code);
}
async function typedBoot(){
 await route("boot-print");const orig=await read("content/chapter-12/boot-print/lesson.s"),ld=await read("content/chapter-12/boot-print/lab.ld");assert.equal(await id("source").inputValue(),orig);assert.equal(await id("project-file-picker").locator("option").count(),2);
 const edited=orig.replace("Hello, UART!","Edited UART");await fill(edited);await id("run").click();await wait("Paused");await p.waitForFunction(()=>document.querySelector("#boot-registers").textContent.includes("sp mod 16 0")&&!document.querySelector("#boot-registers").hidden);
 const records=k=>id(k).textContent().then(x=>JSON.parse(x.split("Full records")[1].trim()));const assembly=await records("project-assembly-records"),elf=await records("project-linked-records");
 assert.deepEqual(assembly.files,[{name:"lesson.s",sha256:sha(edited)},{name:"lab.ld",sha256:sha(ld)}]);assert.match(await id("boot-identity").textContent(),new RegExp(elf.sha256));assert.match(await id("boot-entry").textContent(),/Actual direct ELF entry 0x0000000080000000/);console.log("ACTUAL_TYPED_PAUSE",await id("boot-registers").textContent(),await id("boot-identity").textContent());await shot("typed-boot-paused");
 await tools("program");const cfg=await p.evaluate(()=>JSON.parse(document.querySelector("#lesson-data").textContent).projectDrafts.explore);const bytes=await download("typed-boot.zip"),parsed=await readProjectArchive(new Blob([bytes]),cfg);assert.deepEqual({...parsed.files},{"lesson.s":edited,"lab.ld":ld});assert.deepEqual(parsed.buildOptions,cfg.buildOptions);
 assert.equal(sha(await download("typed-boot.elf","download-elf")),elf.sha256);
 await id("continue").click();await wait("Finished");assert.equal(await id("project-uart").textContent(),"Edited UART\n");assert.match(await id("boot-park").textContent(),/bounded 1000 cycles, not physical timing or OS exit/);console.log("ACTUAL_TYPED_FINAL",await id("project-uart").textContent(),await id("boot-park").textContent());
}
async function optionalHostAndGuide(){
 await route("board-led");assert.equal(await p.locator("#run,#debug,#step,#project-link,#project-assemble").count(),0);
 assert.match(await p.locator(".host-physical").textContent(),/Not tested on a physical board/);
 await id("host-instructions-toggle").click();assert.match(await p.locator('section[data-host-activity="explore"]').textContent(),/Historical pinned build record only.*No current host or board result displayed/s);
 await id("lesson-complete").check();const link=p.locator('a[href="../../pico2/#setup"]');await link.click();assert.ok(p.url().endsWith("/pico2/#setup"));assert.equal(await p.locator("h1").textContent(),"Optional Pico 2 board setup");assert.equal(await p.locator("#pico-build,#pico-source").count(),0);console.log("OPTIONAL_HOST_GUIDE_NO_EXECUTION");await shot("board-guide");
 await p.goto(base+"/");assert.match(await id("course-progress").textContent(),/109 lessons · [1-9]\d* marked complete.*Optional Chapter XIII: 9 lessons · 1 marked complete/);console.log("DISTINCT_REQUIRED_OPTIONAL_PROGRESS",await id("course-progress").textContent());
}
async function externalGuide(tag){
 await p.goto(base+"/using-the-workbench/#optional-baremetal-readings");const section=id("optional-baremetal-readings");await section.waitFor({state:"visible"});assert.match(await section.textContent(),/QEMU/i);assert.match(await section.textContent(),/42/);assert.equal(await section.locator('a[href$=".uf2"]').count(),0);assert.match(await section.textContent(),/recorded baseline and expected cases are not current edited output/i);
 for(const name of ["baremetal-readings.s","baremetal-readings.ld"]){
  const pending=p.waitForEvent("download");await section.locator('a[href$="'+name+'"]').click();const d=await pending,bytes=await readFile(await d.path());assert.equal(bytes.toString(),await read("content/final-transfer/"+name));await writeFile(root+"external-"+tag+"-"+name,bytes);console.log("EXTERNAL_READ_ONLY_DOWNLOAD",tag,name,sha(bytes));
 }
 assert.equal(await p.locator("#own-port-debugger").count(),1);assert.match(await id("own-port-debugger").textContent(),/inspect_result/);assert.equal(await p.locator("#arm-comparison").count(),1);await shot("external-guide-"+tag);
}
try{
 if(process.env.OFFLINE){
  await p.goto(base+"/");await id("app-status-open").click();
  for(let attempt=1;attempt<=4;attempt++){await id("download-update").click();await p.waitForFunction(()=>{const text=document.querySelector("#version-status")?.textContent??"";return text.includes("Downloaded and ready")||text.includes("Download paused");},null,{timeout:180000});const status=await id("version-status").innerText();console.log("OFFLINE_INSTALL",attempt,status);if(status.includes("Downloaded and ready"))break;if(attempt===4)throw Error("Offline installation remained paused");}
  await c.setOffline(true);await hello("offline");assert.equal(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)),true);
  await record("offline-fresh",11,352);assert.equal(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)),true);
  await externalGuide("offline");assert.equal(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)),true);
  console.log("FINAL_OFFLINE_SMOKE_PASS");
 }else{
  await hello("online",{baseline:!process.env.SKIP_BASELINE,throughHome:true});await typedBoot();await record("online-starter",10,320);await optionalHostAndGuide();await externalGuide("online");
  console.log("FINAL_ONLINE_SMOKE_PASS");
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();}
