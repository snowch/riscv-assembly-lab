import assert from "node:assert/strict";
import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "./approved/site/course/project-workspace.js";
import {ownStatsSource,ownStatsLibrary} from "./approved/tests/fixtures/chapter14-own-array.js";
const base="https://snowch.github.io/riscv-assembly-lab",root=new URL(".",import.meta.url).pathname;
const m=JSON.parse(execFileSync("curl",["-fsSL","--max-time","30",base+"/release.json"]));
assert.deepEqual([m.commit,m.id,m.files.length],["2e6347f0ef7f8bfb9b990dfe7082b0c8722f7734","d3db9ddc78604aeeed773e33e10e11f61646f3e752fce87b09de4a975a234279",555]);
const read=path=>readFile(root+"approved/"+path,"utf8"),source=(folder,name="lesson.s")=>read("content/chapter-14/"+folder+"/"+name);
const cfg=JSON.parse(await read("content/chapter-14/array-statistics.json")),data=cfg.blankTaskContract.dataSpecification.source,options=cfg.assessmentProject.buildOptions;
const qual=JSON.parse(await read("content/chapter-14/port-statistics-qualified.json")),portCfg=JSON.parse(await read("content/chapter-14/port-statistics.json")),portOptions={target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"};
const ld=await read("site/course/user.ld"),sha=x=>createHash("sha256").update(x).digest("hex"),library=ownStatsLibrary(data);
const browser=await chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox","--disable-dev-shm-usage"]}),errors=[];
const c=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:process.env.OFFLINE?"dark":"light"}]}]}}),p=await c.newPage(),id=n=>p.locator("#"+n),live=p.locator('[data-live-step="destination"]'),button=k=>p.locator('button[data-chapter-draft="'+k+'"]').first(),wait=s=>p.waitForFunction(s=>document.querySelector("#state-badge").textContent===s,s,{timeout:60000});
p.on("pageerror",e=>errors.push(e.message));
const shot=tag=>p.screenshot({path:root+tag+".png"});
async function route(slug){
 await p.goto(base+"/lessons/"+slug+"/");await p.waitForFunction(()=>Boolean(window.riscvWorkbench));assert.match(await p.getByRole("navigation",{name:"Breadcrumb"}).textContent(),/Chapter 14/);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
 console.log("ROUTE",slug);await shot("initial-"+slug);
}
async function choose(key){const b=button(key);await b.evaluate(e=>{const d=e.closest("details");if(d)d.open=true});await b.click();}
const fill=s=>p.locator(".cm-content").fill(s),select=n=>id("project-file-picker").selectOption(n);
async function pause(){await id("run").click();await wait("Paused");}
async function finish(){await id("continue").click();await wait("Finished");}
async function stats(tag,values){
 await pause();await p.waitForFunction(v=>document.querySelector('[data-live-step="destination"]').textContent.includes(v),values.join(" · "),{timeout:60000});
 const regs=await id("stats-registers").textContent(),out=await id("stats-output").textContent(),guards=await id("stats-guards").textContent(),artifact=await id("stats-artifact").textContent();assert.match(artifact,/ELF SHA-256 [0-9a-f]{64}/);assert.match(guards,/0x1122334455667788.*0x7766554433221100/);console.log("ACTUAL_STATS",tag,regs,out,guards,artifact);await shot(tag);return artifact;
}
async function tools(){if(await id("workspace-tools-dock").isHidden())await id("workspace-tools-toggle").click();}
async function archive(tag,entry,files,buildOptions,identity){
 await tools();const pending=p.waitForEvent("download");await id("download").click();const zip=await readFile(await(await pending).path());const parsed=await readProjectArchive(new Blob([zip]),{entry,files:Object.entries(files).map(([name,source])=>({name,source})),buildOptions});
 assert.deepEqual({...parsed.files},files);assert.deepEqual(parsed.buildOptions,buildOptions);await writeFile(root+tag+".zip",zip);console.log("CURRENT_ZIP",tag,sha(zip),Object.entries(files).map(([k,v])=>[k,sha(v)]));
 if(identity){const pending=p.waitForEvent("download");await id("download-elf").click();const elf=await readFile(await(await pending).path());assert.ok(identity.includes(sha(elf)),identity);await writeFile(root+tag+".elf",elf);console.log("CURRENT_ELF",tag,sha(elf));}
 return zip;
}
async function port(key,tag){
 const row=portCfg.caseTable.find(r=>r.id===key),src=await source(portCfg.projects[key].folder),linker=await source(portCfg.projects[key].folder,"lab.ld");assert.equal(await id("source").inputValue(),src);await pause();
 const result=await id("port-result").textContent(),out=await id("port-output").textContent(),guards=await id("port-guards").textContent(),entry=await id("port-entry").textContent(),returned=await id("port-return").textContent(),loads=await id("port-load-count").textContent(),identity=await id("port-artifact").textContent(),uart=await id("port-uart").textContent();assert.ok(result.includes("s0 "+row.expected[0]+" · s1 "+row.expected[1]+" · s2 "+row.expected[2]));assert.ok(out.includes("+0/+8/+16 "+row.expected.join(" · ")));assert.match(guards,/before 0x1122334455667788.*after 0x7766554433221100.*out_before 0x1122334455667788.*out_after 0x7766554433221100/);assert.match(returned,/SP matches entry.*RA matches entry.*s0–s11 all twelve match entry/);assert.ok(loads.includes("Actual input loads "+(row.input.length?row.input.length+1:0)+" · distinct addresses "+row.input.length));if(!row.input.length)assert.match(entry,/a0 0x0000000000000000 · a1 0/);
 assert.ok(identity.includes(qual.pairs.find(x=>x.id===key).elfSHA256));console.log("ACTUAL_PORT",tag,result,out,guards,entry,returned,loads,identity,uart);await shot(tag);
 const zip=await archive(tag,"lesson.s",{"lesson.s":src,"lab.ld":linker},portOptions,identity);
 await finish();assert.match(await id("port-uart").textContent(),/Final actual UART after park: 2 bytes.*hex 30 0a.*progress marker only/);assert.match(await id("port-park").textContent(),/Actual park.*bounded 1000 cycles.*no physical timing/);console.log("PARK",tag,await id("port-uart").textContent(),await id("port-park").textContent());
 return zip;
}
try{
 if(process.env.OFFLINE){
  await p.goto(base+"/");await id("app-status-open").click();
  for(let attempt=1;attempt<=4;attempt++){await id("download-update").click();await p.waitForFunction(()=>{const s=document.querySelector("#version-status")?.textContent??"";return s.includes("Downloaded and ready")||s.includes("Download paused");},null,{timeout:180000});const status=await id("version-status").innerText();console.log("OFFLINE_INSTALL",attempt,status);if(status.includes("Downloaded and ready"))break;if(attempt===4)throw Error("Offline installation remained paused");}
  await c.setOffline(true);await p.goto(base+"/lessons/multicore-counter/");
  for(const slug of ["array-statistics","separate-caller","debug-statistics","decode-trace","performance-explanation","port-statistics"]){
   await p.getByRole("navigation",{name:"Lesson navigation"}).getByRole("link",{name:/Next lesson/}).click();assert.ok(p.url().endsWith("/lessons/"+slug+"/"),p.url());assert.equal(await p.evaluate(()=>Boolean(navigator.serviceWorker.controller)),true);console.log("OFFLINE_NEXT",slug);
  }
  await choose("ref-empty");await port("empty","offline-null-zero");console.log("OFFLINE_XIV_PASS");
 }else{
  await route("array-statistics");assert.equal(await id("source").inputValue(),"");assert.equal(await button("reference").isDisabled(),true);
  const own=ownStatsSource(["-3","7","2","-5","4"],data);await fill(own);const a=await stats("array-own",["-5","7","5"]);assert.ok(a.includes(sha(own)));const zip=await archive("array-own","lesson.s",{"lesson.s":own,"user.ld":ld},options,a);await finish();assert.equal(await button("reference").isDisabled(),false);await choose("reference");assert.notEqual(await id("source").inputValue(),own);await choose("explore");assert.equal(await id("source").inputValue(),own);
  await route("separate-caller");await select("stats.s");assert.equal(await id("source").inputValue(),"");assert.equal(await button("reference").isDisabled(),true);await fill(library);const ci=await stats("caller-own",["-5","7","5"]);assert.match(await id("stats-registers").textContent(),/Actual a0: 0/);await archive("caller-own","start.s",{"start.s":await source("separate-caller-scaffold","start.s"),"caller.c":await source("separate-caller-scaffold","caller.c"),"stats.s":library,"user.ld":ld},options,ci);await finish();
  await route("debug-statistics");assert.equal(await id("source").inputValue(),await source("debug-statistics-scaffold"));assert.equal(await button("reference").isDisabled(),true);
  await fill(await source("debug-statistics-repaired-starter"));await stats("repair-current",["-5","7","5"]);await finish();assert.equal(await button("reference").isDisabled(),false);
  for(const slug of ["decode-trace","performance-explanation"]){
   await route(slug);assert.equal(await button("reference").isDisabled(),true);assert.equal(await id("assessment-answers").isHidden(),true);await pause();await p.waitForFunction(()=>document.querySelector('[data-live-step="destination"]').textContent.includes("Actual t2 = 10"));console.log("ACTUAL_TRACE",slug,await live.textContent());await shot(slug);await finish();await choose("reference");assert.equal(await id("assessment-answers").isVisible(),true);await choose("explore");assert.equal(await id("assessment-answers").isHidden(),true);await choose("negative");await pause();await p.waitForFunction(()=>document.querySelector('[data-live-step="destination"]').textContent.includes("Actual t2 = -12"));console.log("FRESH_TRACE",slug,await live.textContent());await finish();
  }
  await route("port-statistics");assert.equal(await id("source").inputValue(),"");assert.equal(await id("run").isDisabled(),true);assert.match(await id("port-run-availability").textContent(),/build\/export-only/);
  await choose("reference");const portZip=await port("starter","qualified-starter");await choose("explore");assert.equal(await id("source").inputValue(),"");const src=await source("port-statistics-starter"),annotated=src+"\n# ordinary learner annotation\n";await fill(annotated);assert.equal(await id("run").isDisabled(),true);assert.match(await id("port-run-availability").textContent(),/build\/export-only/);await tools();await id("project-link").click();await wait("Linked");assert.equal(await id("port-detail").isHidden(),true);assert.equal(await id("run").isDisabled(),true);await archive("own-build-only","lesson.s",{"lesson.s":annotated,"lab.ld":await source("port-statistics-starter","lab.ld")},portOptions);console.log("OWN_BUILD_ONLY",await id("port-run-availability").textContent(),await id("project-build-summary").textContent());await shot("own-build-only");
  await id("project-import-input").setInputFiles({name:"current.zip",mimeType:"application/zip",buffer:portZip});await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));assert.equal(await id("source").inputValue(),src);assert.equal(await id("run").isEnabled(),true);await port("starter","own-reimport-qualified");await id("restore").click();assert.equal(await id("source").inputValue(),annotated);assert.equal(await id("run").isDisabled(),true);console.log("OWN_REFERENCE_EXPORT_REIMPORT_RESTORE_PASS");
  console.log("ONLINE_XIV_PASS");
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
