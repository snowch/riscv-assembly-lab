// Copyright © 2026 Christopher Snow
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {typedPortScope} from "../site/course/port-typed-scope.js";
import {validateProjectRequest,buildProject} from "../site/course/project-builder.js";
import {assets,factories} from "../tools/course-runner.js";
import {currentPortObservation} from "../site/course/port-statistics-observation.js";
import pairs from "../site/course/port-typed-scope-data.js";
const root=new URL("../content/chapter-14/",import.meta.url),cfg=JSON.parse(await readFile(new URL("port-statistics.json",root),"utf8"));
const options={target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"};
const lesson={id:"port-statistics",kind:"program",language:"asm",target:"bare-metal",typedPortReference:true};
const project=async key=>{
 const p=cfg.projects[key];
 return {entry:p.entry,files:await Promise.all(p.files.map(async name=>({name,source:await readFile(new URL(p.folder+"/"+name,root),"utf8")}))),buildOptions:options};
};
const sha=x=>createHash("sha256").update(x).digest("hex");
test("all eleven exact ordinary current pairs are the only scoped one-hart ports; ordinary comment edits are build-only",async()=>{
 assert.equal(pairs.length,11);
 for(const row of cfg.caseTable){
  const p=await project(row.id);
  const pair=pairs.find(x=>x.id===row.id);
  assert.equal(pair.source,p.files[0].source);assert.equal(pair.linker,p.files[1].source);
  assert.deepEqual(typedPortScope(p),{id:row.id,count:row.input.length,elfSHA256:pair.elfSHA256});
  assert.deepEqual(validateProjectRequest(p,lesson,"run"),p);
  const edited={...p,files:p.files.map(f=>f.name==="lesson.s"?{...f,source:f.source+"\n# ordinary learner annotation\n"}:f)};
  assert.equal(typedPortScope(edited),null);assert.deepEqual(validateProjectRequest(edited,lesson,"link"),edited);
  assert.throws(()=>validateProjectRequest(edited,lesson,"run"),/build\/export-only/);
 }
 assert.equal(typedPortScope(await project("blank")),null);
});
test("current exact port linked boundaries and normal output allocation are derived from actual assembler/linker artifacts",async()=>{
 for(const key of cfg.caseTable.map(r=>r.id)){
  const p=await project(key),b=await buildProject(p,assets,factories);
  const s=b.portScope,row=cfg.caseTable.find(r=>r.id===key);
  assert.equal(s.id,key);assert.equal(s.count,row.input.length);assert.equal(s.end-s.values,row.input.length*8);
  assert.equal(s.windows.out.length,24);assert.equal(s.stackTop-s.stackBottom,4096);
  assert.equal(s.loads.length,2);assert.equal(s.result,b.symbols.find(x=>x.name==="inspect_result").address);
  assert.equal(b.project.artifact.elf.sha256,sha(b.elf));assert.equal(b.project.artifact.elf.sha256,s.elfSHA256);assert.equal(b.project.artifact.files[0].sha256,sha(p.files[0].source));
 }
});
test("port observation requires exact operation, current pause and bound park identity",()=>{
 const identity={runId:"current",elfSHA256:"elf",projectSHA256:"project",projectOperation:2};
 const a={...identity,phase:"pause",atResult:true,pc:"0x1000",pauseId:4,uartBytes:[48]};
 const view={context:lesson,build:{project:{hartCount:1},portIdentity:identity,symbols:[{name:"inspect_result",address:4096}]},state:{portObservation:a},paused:true,busy:false,pauseId:4,pc:"4096"};
 assert.equal(currentPortObservation(view,lesson).phase,"pause");
 assert.equal(currentPortObservation({...view,stale:true},lesson),null);
 const park={projectOperation:2,arrivalPC:"0x2000",portObservation:{...identity,phase:"park",pc:"0x2000",checkpointPC:"0x1000",checkpointPauseId:4,uartBytes:[48,10]}};
 assert.deepEqual(currentPortObservation({...view,paused:false,badge:"Finished",parkObservation:park},lesson).uartBytes,[48,10]);
 assert.equal(currentPortObservation({...view,paused:false,badge:"Finished",parkObservation:{...park,projectOperation:3}},lesson),null);
});
