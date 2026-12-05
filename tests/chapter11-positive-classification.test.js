// Copyright © 2026 Christopher Snow
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {classificationMarkup,recordedMarkup} from "../site/course/chapter11-classification.js";
import {currentPositiveXi} from "../site/course/chapter11-positive-observation.js";
const record=JSON.parse(readFileSync(new URL("../content/chapter-11/recorded-positive-references.json",import.meta.url)));
test("11.1/11.4/11.7 classification is static, named, distinct from current user observations",()=>{
 for(const id of ["privilege-csr","exceptions-interrupts","guard-page-fault"]){
  const lesson=JSON.parse(readFileSync(new URL("../content/chapter-11/"+id+".json",import.meta.url)));
  const markup=classificationMarkup(lesson);
  assert.match(markup,/Conceptual/);assert.match(markup,/Reveal answer/);assert.doesNotMatch(markup,/<(?:input|select|button|form)\b/);
 }
 const permission=classificationMarkup(JSON.parse(readFileSync(new URL("../content/chapter-11/guard-page-fault.json",import.meta.url))));
 const assumptions="Here MXR (make executable readable) is off; accessed (A) and dirty (D) bits are already set. In this simplified model an execute-only page is not readable; actual translation also depends on other architectural state.";
 assert.ok(permission.includes(assumptions)&&permission.indexOf(assumptions)<permission.indexOf("<table"));
 assert.match(permission,/model assumptions, not observed flags/);
 assert.match(permission,/An out-of-range array index is a programming error\. Page permissions restrict accesses at a different level; this example does not test their enforcement\./);
 assert.match(permission,/user read allowed, user write denied; supervisor-only denies user access; invalid mapping denies translation/);
 assert.doesNotMatch(permission,/relocated|4\.4/);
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

test("canonical positive configurations expose only complete ordinary starter and authored classification",()=>{
 const files={"privilege-csr":"privilege-csr-repair.s","exceptions-interrupts":"exceptions-interrupts-shared.s","guard-page-fault":"ordinary-array-load.s"};
 for(const [id,file] of Object.entries(files)){
  const lesson=JSON.parse(readFileSync(new URL("../content/chapter-11/"+id+".json",import.meta.url)));
  assert.equal(lesson.sourceFile,file);
  assert.equal(lesson.foldSource,false);assert.deepEqual(lesson.chapterDrafts,{});
  assert.match(lesson.firstRun,/Run/);assert.ok(lesson.before.length&&lesson.classification.rows.length);
  const source=readFileSync(new URL("../content/chapter-11/"+file,import.meta.url),"utf8");
  assert.match(source,/^inspect_result:$/m);
  const boardRead=".ifdef LAB_PICO2\n    .option arch,+zicsr\n    csrr t3,mhartid\n.endif\n";
  if(id==="privilege-csr")assert.ok(source.includes(boardRead));
  assert.doesNotMatch(source.replace(boardRead,""),/fault_here:|\bcsrr\b|\bcsrw\b/);
  assert.doesNotMatch(JSON.stringify(lesson),/privilege-csr-satp\.s|exception-guard-page-fault\.s|guard-page-fault-repair\.s|privilege-csr-machine\.s/);
 }
});
test("recorded display is readable and exact immutable origin archive inventory is retained",()=>{
 const elf=recordedMarkup("elf",record.elf),ecall=recordedMarkup("ecall",record.ecall);
 assert.match(elf,/31 \(0x1f\)/);assert.match(elf,/bitmasks, not page sizes/);assert.match(elf,/ELF segment flags use a different layout/);
 assert.match(elf,/77 6f 72 6b 62 65 6e 63 68 00/);assert.match(ecall,/48 69 0a \(Hi, LF\)/);
 const manifest=JSON.parse(readFileSync(new URL("../docs/review-evidence/chapter11-recorded-positive-local/original-archive-manifest.json",import.meta.url)));
 assert.deepEqual(manifest.entries.map(x=>x.files.length),[10,9,9]);
 for(const entry of manifest.entries){
  assert.equal(entry.head,record[entry.name].head);assert.equal(entry.acceptanceComment,record[entry.name].comment);
  const paths=new Set(entry.files.map(f=>f.path));assert.equal(paths.size,entry.files.length);
  for(const file of entry.files){assert.ok(file.path.startsWith(entry.treePath+"/"));assert.match(file.blob,/^[0-9a-f]{40}$/);}
  assert.ok(entry.files.some(f=>f.path.endsWith("/wasm-runs.jsonl")));
  assert.ok(entry.files.some(f=>f.path.endsWith("/verify-recorded.py")));
  assert.match(recordedMarkup(entry.name,record[entry.name]),/Original evidence tree/);
 }
});
