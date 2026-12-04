import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {typedTimerInterruptScope} from "../site/course/timer-typed-scope.js";
import {typedBaremetalMarkup} from "../site/course/typed-baremetal-observation.js";
const base=new URL("../content/chapter-12/",import.meta.url);
const read=n=>readFile(new URL(n,base),"utf8");
const cfg=async id=>JSON.parse(await read(id+".json"));
test("12.2–12.7 canonical expanded ordinary-only manifest (historical fixtures not learner projects)",async()=>{
 for(const id of ["startup-storage","linker-placement","mmio-poll","timer-compare","trap-save-restore","uart-timer-counter"]){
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
test("12.7 author-only held normal counter scope",async()=>{
 const c=await cfg("uart-timer-counter");
 assert.match(c.integrationGate,/BLOCKED.*12.6/);
 assert.match(c.experiment.task,/COUNT 0, 1, 3, 5 or 9.*1000, 10000 or 100000.*Predict output/);
 assert.deepEqual(c.cases.map(r=>r[0]),[0,1,3,5,9]);
});
