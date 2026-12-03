// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {classificationMarkup,recordedMarkup} from "../site/course/chapter11-classification.js";
import {currentPositiveXi} from "../site/course/chapter11-positive-observation.js";
const record=JSON.parse(readFileSync(new URL("../content/chapter-11/recorded-positive-references.json",import.meta.url)));
test("11.1/11.4/11.7 classification is static, named, distinct from current user observations",()=>{
 for(const id of ["privilege-csr","exceptions-interrupts","guard-page-fault"]){
  const markup=classificationMarkup(id);
  assert.match(markup,/Conceptual/);assert.match(markup,/Reveal answer/);assert.doesNotMatch(markup,/<(?:input|select|button|form)\b/);
 }
 assert.match(classificationMarkup("guard-page-fault"),/relocated 4.4/);
 for(const [name,entry] of Object.entries(record)){
  assert.match(recordedMarkup(name,entry),/Recorded reference — not this run/);
  assert.match(recordedMarkup(name,entry),new RegExp(entry.head));
  for(const k of ["sourceSHA256","elfSHA256","kernelSHA256"])assert.match(entry[k],/^[0-9a-f]{64}$/);
 }
});
test("11.1/11.7 only current linked user checkpoint registers, stale and unavailable suppressed",()=>{
 const build={symbols:[{name:"inspect_result",address:0x10000}],disassembly:[{address:0x10000}]};
 for(const [id,expected] of [["privilege-csr",{pc:"0x10000",value:"23"}],["guard-page-fault",{pc:"0x10000",value:"5",address:"0x11020"}]]){
  const lesson={id,positiveXiReference:true};
  const current={context:{id},paused:true,stale:false,busy:false,source:"ordinary",buildSource:"ordinary",state:{registers:{t2:23n,a3:0x11020n,a4:5n}},build,pc:0x10000n};
  assert.deepEqual(currentPositiveXi(current,lesson),expected);
  for(const override of [{stale:true},{busy:true},{paused:false},{source:"changed"},{pc:0x10004n},{state:null},{context:{id:"other"}}])assert.equal(currentPositiveXi({...current,...override},lesson),null);
 }
});
test("accepted positive historical projections match retained exact raw records",()=>{
 const raw=name=>readFileSync(new URL("../docs/review-evidence/chapter11-recorded-positive-local/"+name+"-starter-cold.jsonl",import.meta.url),"utf8").trim().split("\n").map(JSON.parse);
 const timer=raw("timer-preemption"),ecall=raw("ecall-trace"),elf=raw("elf-stack");
 for(const [name,rows] of [["timer",timer],["ecall",ecall],["elf",elf]])for(const k of ["sourceSHA256","elfSHA256","kernelSHA256"])assert.equal(record[name][k],rows[0][k]);
 const t=record.timer.events;assert.equal(t[0].pc,timer[3].savedPC);assert.equal(t[0].cause,timer[3].cause);assert.equal(t[1].to,timer[6].to);assert.equal(t[2].pid,timer[13].pid);assert.equal(t[2].pc,timer[13].pc);
 const e=ecall[1].trace;assert.equal(record.ecall.events[0].cause,e.find(x=>x.stage==="actual-user-trap").cause);assert.equal(record.ecall.events[1].pc,e.find(x=>x.stage==="actual-user-return").pc);
 assert.deepEqual(record.elf.entry.programMappedPages,elf[1].programMappedPages);assert.equal(record.elf.entry.argc,elf[2].a0Argc);assert.equal(record.elf.entry.argv,elf[2].a1Argv);
});
