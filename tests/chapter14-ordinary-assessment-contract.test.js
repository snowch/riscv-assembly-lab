// Copyright © 2026 Christopher Snow
// Authored ordinary assessment/refinement metadata only; no CPU replay.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const root=new URL("../content/chapter-14/",import.meta.url);
const read=f=>readFile(new URL(f,root),"utf8");
const cfg=async id=>JSON.parse(await read(id+".json"));
const source=(p,f)=>read(p.folder+"/"+f);
test("14.2 explicit complete callers, blank own library and separate ordinary fresh references",async()=>{
 const c=await cfg("separate-caller"),b=c.blankTaskContract;
 assert.equal(c.foldSource,false);assert.equal(b.startProject,"scaffold");
 assert.deepEqual(b.completeVisibleFiles,["start.s","caller.c"]);
 assert.equal(b.blankLibrary,"stats.s");assert.equal(b.referenceRevealOnly,true);
 assert.equal(c.projects[b.referenceProject].revealOnly,true);
 assert.equal(c.caseTable.length,11);assert.deepEqual(c.caseTable.map(r=>[r.input,...r.expected]),c.cases);
 for(const row of c.caseTable){
  const p=c.projects[row.practiceProject],r=c.projects[row.referenceProject],abi=c.projects[row.abiPracticeProject],abiRef=c.projects[row.abiReferenceProject];
  assert.equal(p.revealOnly,false);assert.equal(abi.revealOnly,false);assert.equal(r.revealOnly,true);assert.equal(abiRef.revealOnly,true);
  assert.deepEqual(p.files,["start.s","caller.c","stats.s"]);assert.deepEqual(abi.files,["start.s","stats.s"]);
  assert.deepEqual(p.exportFiles,p.files);assert.deepEqual(abi.exportFiles,abi.files);
  assert.equal(await source(p,"stats.s"),"");assert.equal(await source(abi,"stats.s"),"");
  for(const f of ["start.s","caller.c"])assert.equal(await source(p,f),await source(r,f));
  assert.equal(await source(abi,"start.s"),await source(abiRef,"start.s"));
  assert.match(row.ownDraftTask,/own stats.s/);
  const csrc=await source(p,"caller.c");
  assert.match(csrc,/typedef char require_lp64\[sizeof\(long\)==8\?1:-1\];/);
  assert.doesNotMatch(csrc,/\bvolatile\b|\(i64\*\)observed\.result/);
  const inp=row.input.map(BigInt),sorted=[...inp].sort((a,b)=>a<b?-1:a>b?1:0);
  const expected=inp.length?[sorted[0],sorted.at(-1),BigInt.asIntN(64,inp.reduce((a,b)=>a+b,0n))]:[0n,0n,0n];
  assert.deepEqual(row.expected,expected.map(String));
  if(row.id==="empty"){assert.match(csrc,/stats\(\(const i64\*\)0, 0, observed\.result\);/);assert.doesNotMatch(csrc,/\binput\s*\[/);}
  else if(row.id!=="starter")assert.match(csrc,/stats\(input\.values, sizeof\(input\.values\)\/sizeof\(input\.values\[0\]\), observed\.result\);/);
  for(const [i,value] of row.expected.entries()){
   const literal=value==="-9223372036854775808"?"(-9223372036854775807L-1L)":row.id==="starter"?value:value+"L";
   assert.ok(csrc.includes("observed.result["+i+"]=="+literal),row.id+" expected C literal "+i);
  }
 }
 assert.match(c.manualRubric.objects,/undefined stats symbol.*defined exported stats.*actual linked stats call/);
 assert.match(c.manualRubric.cCaller,/named observed allocated 40-byte struct.*left at \+0.*\+8\/\+16\/\+24.*right at \+32/);
 assert.match(c.manualRubric.abiCaller,/sp_before.*s0–s11.*0x10–0x1b.*distinct in-range/);
 assert.match(c.experiment.hint,/no C test return convention/);
 assert.match(c.projects["unresolved-diagnostic"].purpose,/Link-only.*no CPU execution/);
});
test("14.4 current ordinary decode worksheet and fresh data cases keep starter answers separately revealed",async()=>{
 const c=await cfg("decode-trace");assert.equal(c.foldSource,false);
 const w=c.worksheet;assert.equal(w.currentOnly,true);assert.equal(w.referenceRevealOnly,true);assert.equal(w.expectedSeparate,true);
 assert.equal(w.decodeRows.length,3);assert.match(w.decodeRows[2],/signed branch byte offset/);
 assert.match(c.experiment.task,/values only.*actual linked \.text.*no arbitrary branch targets or instruction-byte edits/);
 for(const r of w.freshCases){
  const s=await source(c.projects[r.project],"lesson.s");
  assert.ok(s.includes("values: .dword "+r.input.join(",")));
  assert.match(s,/li t1,3/);assert.equal(r.expectedSum,r.input.reduce((a,b)=>a+b,0));
 }
 for(const value of Object.values(c.referenceReveal).filter(v=>typeof v==="string"&&v.startsWith("0x")))assert.ok(!JSON.stringify([c.before,c.firstRun,c.experiment]).includes(value));
});
test("14.5 conceptual worksheet uses current trace and starter model answers never in visible task",async()=>{
 const c=await cfg("performance-explanation"),decode=await cfg("decode-trace");
 assert.deepEqual(c.projects.starter,decode.projects.starter);
 assert.equal(c.foldSource,false);assert.equal(c.worksheet.currentTraceRequired,true);assert.equal(c.worksheet.referenceRevealOnly,true);
 assert.match(c.before.join(" "),/two-cycle penalty per actually taken branch.*without overlap or cache cost/);
 assert.match(c.before.join(" "),/cold, read-only, 32-byte lines, four sets.*model assumption/);
 const visible=JSON.stringify([c.before,c.firstRun,c.experiment,c.worksheet.actualTrace,c.worksheet.conceptualPipeline,c.worksheet.conceptualCache]);
 assert.doesNotMatch(visible,/actual result 10|totalWithForwarding|totalWithoutForwarding|\b26\b|\b35\b/);
 assert.ok(c.worksheet.conceptualCache.every(e=>!("hits" in e)&&!("misses" in e)));
 assert.match(c.worksheet.starterReferenceScope,/only to the unmodified stated example/);
 assert.equal(c.referenceReveal.unmodifiedStarter.expectedSignedResult,10);
 assert.match(c.referenceReveal.unmodifiedStarter.scope,/expected value, not current observed state/);
 for(const r of c.worksheet.freshCases){
  const s=await source(c.projects[r.project],"lesson.s");
  assert.ok(s.includes("values: .dword "+r.input.join(",")));assert.ok(s.includes("li t1,"+r.count));
 }
});
