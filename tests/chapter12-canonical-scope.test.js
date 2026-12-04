import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {typedTimerInterruptScope} from "../site/course/timer-typed-scope.js";
import {typedBaremetalMarkup} from "../site/course/typed-baremetal-observation.js";
const base=new URL("../content/chapter-12/",import.meta.url);
const read=n=>readFile(new URL(n,base),"utf8");
const cfg=async id=>JSON.parse(await read(id+".json"));
test("12.1–12.7 canonical expanded ordinary-only manifest (historical fixtures not learner projects)",async()=>{
 for(const id of ["boot-print","startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"]){
  const c=await cfg(id);
  assert.equal(c.foldSource,false);
  assert.deepEqual(Object.keys(c.projects),["starter"]);
  assert.equal(c.projects.starter.entry,"lesson.s");
  assert.deepEqual(c.projects.starter.files,["lesson.s","lab.ld"]);
  assert.deepEqual(c.projects.starter.exportFiles,c.projects.starter.files);
  assert.match(c.integrationGate,/browser bare-metal target/);
  assert.ok(c.firstRun&&c.experiment.task&&c.experiment.hint);
  assert.doesNotMatch(c.experiment.task,/Run the faulty|Repair the missing|remove the zero store|0x55\/0xaa|broken version/i);
 }
});
test("12.6 exact nine positive pairs and DELTA; conceptual frame never represented as current values",async()=>{
 const id="trap-save-restore",c=await cfg(id);
 const expected=[["0x1234","0x5678"],["7","9"],["-1","0"]].flatMap(([a,b])=>[1000,10000,100000].map(d=>[a,b,d]));
 assert.deepEqual(c.cases,expected);
 assert.match(c.firstRun,/sentinel li lines just before enabling mstatus.*not earlier MMIO.*7\/9.*−1\/0.*predict/i);
 assert.match(c.experiment.task,/not the earlier t0\/t1 MMIO instructions/);
 assert.deepEqual(c.conceptualFrame.slots,[["sp+0","t0"],["sp+8","t1"],["sp+16","t2"],["sp+24","t3"]]);
 assert.match(c.conceptualFrame.title,/Conceptual.*not actual memory/);
 assert.match(c.conceptualFrame.explanation,/mtvec.*mepc.*mcause.*mret.*high bit and code 7.*reloads the saved t2=8/);
 const starter=await read(id+"/lesson.s"),linker=await read(id+"/lab.ld");
 const buildOptions={target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"};
 for(const [a,b,delta] of c.cases){
  const source=starter.replace("DELTA,10000","DELTA,"+delta).replace("li t0,0x1234","li t0,"+a).replace("li t1,0x5678","li t1,"+b);
  assert.deepEqual(typedTimerInterruptScope({entry:"lesson.s",files:[{name:"lesson.s",source},{name:"lab.ld",source:linker}],buildOptions}),{kind:"trap",delta,sentinels:[a,b]});
 }
 const markup=typedBaremetalMarkup({...c,typedTimerInterruptReference:true});
 assert.match(markup,/id="typed-current-details" hidden/);
 assert.match(markup,/id="typed-trap-concept".*sp\+16.*t2/);
});
test("12.7 ordinary counter scope after scoped reference approval",async()=>{
 const c=await cfg("uart-timer-counter");
 assert.match(c.integrationGate,/7398153969.*Current full exact-head CI, independent integrated chapter/);
 assert.match(c.experiment.task,/COUNT 0, 1, 3, 5 or 9.*1000, 10000 or 100000.*Predict output/);
 assert.deepEqual(c.cases.map(r=>r[0]),[0,1,3,5,9]);
 assert.match(c.counterConcept.title,/Conceptual.*not the current trace/);
 assert.match(c.counterConcept.omission,/if an increment were omitted.*no missing-increment or non-progress variant runs/);
 const starter=await read(c.id+"/lesson.s"),linker=await read(c.id+"/lab.ld");
 const buildOptions={target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"};
 for(const [count] of c.cases)for(const delta of [1000,10000,100000]){
  const source=starter.replace("COUNT,3","COUNT,"+count).replace("DELTA,10000","DELTA,"+delta);
  assert.deepEqual(typedTimerInterruptScope({entry:"lesson.s",files:[{name:"lesson.s",source},{name:"lab.ld",source:linker}],buildOptions}),{kind:"counter",delta,count});
 }
});
test("all seven generated current candidate definitions equal the canonical learner manifest",async()=>{
 const ids=["boot-print","startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"];
 const catalogue=JSON.parse(await readFile(new URL("../site/course/catalog.json",import.meta.url),"utf8"));
 assert.deepEqual(catalogue.filter(l=>l.module==="chapter-12").map(l=>l.id),ids);
 for(const [i,id] of ids.entries()){
  const c=await cfg(id),html=await readFile(new URL("../site/lessons/"+id+"/index.html",import.meta.url),"utf8");
  const gen=JSON.parse(html.match(/<script type="application\/json" id="lesson-data">([\s\S]*?)<\/script>/)[1]);
  for(const key of ["firstRun","firstObservation","experiment","cases","foldSource","projects","integrationGate","unit"])assert.deepEqual(gen[key],c[key],id+" "+key);
  assert.equal(gen.unit,"12."+(i+1));
  assert.equal(gen.projectDrafts.explore.files.length,2);
  for(const f of gen.projectDrafts.explore.files)assert.equal(f.source,await read(id+"/"+f.name));
 }
});
