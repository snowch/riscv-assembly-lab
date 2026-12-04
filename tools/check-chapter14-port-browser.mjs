// Copyright © 2026 Christopher Snow
// Genuine production typed port worker only, eleven exact ordinary pairs.
// A benign edited own port is linked/exported, never executed.
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {chromium} from "@playwright/test";
import {readProjectArchive} from "../site/course/project-workspace.js";
const base=process.env.BASE_URL??"http://127.0.0.1:4714",out=process.env.ARTIFACTS??".build/xiv-port";
const cfg=JSON.parse(await readFile(new URL("../content/chapter-14/port-statistics.json",import.meta.url),"utf8"));
const qualified=JSON.parse(await readFile(new URL("../content/chapter-14/port-statistics-qualified.json",import.meta.url),"utf8"));
const options={target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"};
const file=(key,name)=>readFile(new URL("../content/chapter-14/"+cfg.projects[key].folder+"/"+name,import.meta.url),"utf8");
const hash=s=>createHash("sha256").update(s).digest("hex");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}),errors=[];
await mkdir(out,{recursive:true});
const id=(p,n)=>p.locator("#"+n);
const wait=async(p,state)=>{
 await p.waitForFunction(state=>[state,"Error"].includes(document.querySelector("#state-badge").textContent),state,{timeout:60000});
 assert.equal(await id(p,"state-badge").textContent(),state,await id(p,"run-status").textContent()+" "+await id(p,"diagnostic-lines").textContent());
};
async function context(w,theme,visit=true){
 const cx=await browser.newContext({viewport:{width:w,height:w===360?800:w===1440?1000:900},isMobile:w===360,hasTouch:w===360,acceptDownloads:true,storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:"riscv-assembly-lab:runner-intro:1",value:"1"},{name:"riscv-assembly-lab:theme",value:theme}]}]}}),p=await cx.newPage();
 p.on("pageerror",e=>{errors.push(e.message);console.log("PAGEERROR",e.stack)});
 if(visit){await p.goto(base+"/lessons/port-statistics/");await p.waitForFunction(()=>!document.querySelector("#project-link").disabled);}
 return [p,cx];
}
async function choose(p,key){
 const b=p.locator('button[data-chapter-draft="'+key+'"]').first();await b.evaluate(el=>{const details=el.closest("details");if(details)details.open=true;});await b.click();
}
async function capture(p,tag,actual){
 await id(p,"run").evaluate(el=>el.scrollIntoView({block:"center"}));
 const g=await p.evaluate(actual=>{const rect=e=>e.getBoundingClientRect().toJSON();return {w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,run:rect(document.querySelector("#run")),editor:rect(document.querySelector("#source-editor")),availability:rect(document.querySelector("#port-run-availability")),rows:actual?["last","destination","interpretation"].flatMap(k=>{const e=document.querySelector('[data-live-step="'+k+'"]'),r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].map(x=>x.toJSON())}):[]}},actual);
 assert.equal(g.overflow,0);for(const r of [g.run,g.availability,...g.rows])assert.ok(r.top>=0&&r.bottom<=g.h&&r.left>=0&&r.right<=g.w,tag+" "+JSON.stringify(g));
 console.log("GEOMETRY",tag,JSON.stringify(g));await p.screenshot({path:out+"/"+tag+".png"});
}
async function show(p,row,tag){
 await id(p,"run").click();await wait(p,"Paused");
 const result=await id(p,"port-result").textContent(),out=await id(p,"port-output").textContent(),guards=await id(p,"port-guards").textContent(),entry=await id(p,"port-entry").textContent(),returned=await id(p,"port-return").textContent(),loads=await id(p,"port-load-count").textContent(),identity=await id(p,"port-artifact").textContent(),pauseUart=await id(p,"port-uart").textContent();
 assert.ok(result.includes("s0 "+row.expected[0]+" · s1 "+row.expected[1]+" · s2 "+row.expected[2]),result);
 assert.ok(out.includes("+0/+8/+16 "+row.expected.join(" · ")),out);
 assert.match(guards,/before 0x1122334455667788.*after 0x7766554433221100.*out_before 0x1122334455667788.*out_after 0x7766554433221100/);
 assert.match(returned,/SP matches entry.*RA matches entry.*s0–s11 all twelve match entry/);
 assert.ok(loads.includes("Actual input loads "+(row.input.length?row.input.length+1:0)+" · distinct addresses "+row.input.length));
 if(row.input.length===0)assert.match(entry,/a0 0x0000000000000000 · a1 0/);
 assert.match(pauseUart,/Actual UART at result: [012] bytes?/);assert.match(identity,/Current ELF SHA-256 [a-f0-9]{64} · project SHA-256 [a-f0-9]{64}/);assert.ok(identity.includes(qualified.pairs.find(x=>x.id===row.id).elfSHA256),identity);
 console.log("ACTUAL_PAUSE",tag,result,out,guards,entry,returned,loads,pauseUart,identity);await capture(p,tag+"-pause",true);
 return identity;
}
async function finish(p,tag){
 await id(p,"continue").click();await wait(p,"Finished");
 const uart=await id(p,"port-uart").textContent(),park=await id(p,"port-park").textContent();assert.match(uart,/Final actual UART after park: 2 bytes.*hex 30 0a.*progress marker only/);
 assert.match(park,/Actual park.*bounded 1000 cycles.*no physical timing/);assert.match(await id(p,"port-result").textContent(),/Observed earlier at inspect_result/);
 console.log("ACTUAL_PARK",tag,uart,park);await capture(p,tag+"-park",true);
}
async function archive(p,key,src){
 if(await id(p,"download").isHidden())await id(p,"workspace-tools-toggle").click();
 const pending=p.waitForEvent("download");await id(p,"download").click();const path=await(await pending).path();
 const linker=await file(key,"lab.ld"),actual=await readProjectArchive(new Blob([await readFile(path)]),{entry:"lesson.s",files:[{name:"lesson.s",source:src},{name:"lab.ld",source:linker}],buildOptions:options});
 assert.deepEqual({...actual.files},{"lesson.s":src,"lab.ld":linker});assert.deepEqual(actual.buildOptions,options);return path;
}
async function ownJourney(p){
 await choose(p,"explore");assert.equal(await id(p,"source").inputValue(),"");assert.equal(await id(p,"run").isDisabled(),true);
 const row=cfg.caseTable[0],source=await file("starter","lesson.s");
 await p.locator(".cm-content").fill(source);await p.waitForFunction(()=>!document.querySelector("#run").disabled);
 const identity=await show(p,row,"own-exact");const zip=await archive(p,"starter",source);
 const elfWait=p.waitForEvent("download");await id(p,"download-elf").click();const elf=await readFile(await(await elfWait).path());assert.ok(identity.includes(hash(elf)));
 await id(p,"stop").click();await wait(p,"Stopped");assert.equal(await id(p,"port-detail").isHidden(),true);
 await p.locator(".cm-content").fill(source+"\n# ordinary learner annotation\n");assert.equal(await id(p,"run").isDisabled(),true);assert.equal(await id(p,"debug").isDisabled(),true);assert.equal(await id(p,"step").isDisabled(),true);assert.match(await id(p,"port-run-availability").textContent(),/build\/export-only/);
 if(await id(p,"project-link").isHidden())await id(p,"workspace-tools-toggle").click();await id(p,"project-link").click();await wait(p,"Linked");
 assert.equal(await id(p,"run").isDisabled(),true);assert.equal(await id(p,"port-detail").isHidden(),true);assert.equal(await id(p,"download-elf").isEnabled(),true);
 await archive(p,"starter",source+"\n# ordinary learner annotation\n");console.log("BUILD_ONLY",await id(p,"port-run-availability").textContent(),await id(p,"project-build-summary").textContent());await capture(p,"own-build-only",false);
 await id(p,"project-import-input").setInputFiles(zip);await p.waitForFunction(()=>document.querySelector("#project-import-status").textContent.includes("All project files imported"));
 assert.equal(await id(p,"source").inputValue(),source);assert.equal(await id(p,"run").isEnabled(),true);
 assert.equal(await show(p,row,"own-replayed"),identity);await finish(p,"own-replayed");
 await id(p,"restore").click();assert.equal(await id(p,"source").inputValue(),source+"\n# ordinary learner annotation\n");assert.equal(await id(p,"run").isDisabled(),true);assert.equal(await id(p,"port-detail").isHidden(),true);
 await choose(p,"reference");assert.equal(await id(p,"source").inputValue(),source);await choose(p,"explore");assert.equal(await id(p,"source").inputValue(),source+"\n# ordinary learner annotation\n");
 console.log("OWN_ARCHIVE_UNDO_STOP_SEPARATE_PASS");
}
try{
 const widths=[[360,"light"],[360,"dark"],[768,"light"],[768,"dark"],[1024,"light"],[1024,"dark"],[1440,"light"],[1440,"dark"],[1440,"light"],[1440,"dark"],[1440,"light"]];
 const rows=process.argv.includes("--starter-only")?[cfg.caseTable[0]]:cfg.caseTable;
 for(const [i,row] of rows.entries()){
  const [w,theme]=widths[i],[p,c]=await context(w,theme);
  assert.equal(await id(p,"source").inputValue(),"");assert.equal(await id(p,"run").isDisabled(),true);assert.match(await id(p,"port-run-availability").textContent(),/build\/export-only/);await capture(p,row.id+"-initial-"+w+"-"+theme,false);
  await choose(p,row.id==="starter"?"reference":"ref-"+row.id);assert.equal(await id(p,"source").inputValue(),await file(row.id,"lesson.s"));await p.waitForFunction(()=>!document.querySelector("#run").disabled);
  await show(p,row,row.id+"-"+w+"-"+theme);await finish(p,row.id+"-"+w+"-"+theme);
  if(i===0&&!process.argv.includes("--starter-only"))await ownJourney(p);await c.close();
 }
 if(!process.argv.includes("--starter-only")){
  const [p,c]=await context(360,"dark",false);await p.goto(base+"/");await id(p,"app-status-open").click();await id(p,"download-update").click();await p.waitForFunction(()=>document.querySelector("#version-status").textContent.includes("Downloaded and ready"),null,{timeout:120000});
  await c.setOffline(true);await p.goto(base+"/lessons/port-statistics/");await p.waitForFunction(()=>!document.querySelector("#project-link").disabled);await choose(p,"ref-empty");await show(p,cfg.caseTable.find(r=>r.id==="empty"),"offline-empty");await finish(p,"offline-empty");await c.close();
 }
 assert.deepEqual(errors,[]);console.log("PORT_PRODUCTION_BROWSER_PASS");
}finally{await browser.close()}
