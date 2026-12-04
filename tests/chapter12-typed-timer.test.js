// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {typedTimerScope} from "../site/course/timer-typed-scope.js";
import {validateProjectRequest,assembleProject,linkProject} from "../site/course/project-builder.js";
import {readElf} from "../site/course/elf.js";
import {projectArchive,readProjectArchive} from "../site/course/project-workspace.js";
import {assets,factories} from "../tools/course-runner.js";
const read=n=>readFile(new URL("../content/chapter-12/timer-compare/"+n,import.meta.url),"utf8");
const lesson={id:"timer-compare",kind:"program",language:"asm",target:"bare-metal",typedTimerReference:true};
test("12.5 only authored bounded timer profile runs, actual linked result and disarm identity",async()=>{
 const source=await read("lesson.s"),linker=await read("lab.ld");
 const project=d=>({entry:"lesson.s",files:[{name:"lesson.s",source:source.replace("DELTA,10000","DELTA,"+d)},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
 for(const delta of [0,100,10000,100000]){
  const p=project(delta);assert.deepEqual(typedTimerScope(p),{delta});
  assert.deepEqual(validateProjectRequest(p,lesson,"run"),p);
  const built=await linkProject(await assembleProject(p,assets,factories)),elf=readElf(built.elf);
  assert.deepEqual(built.timerScope,{delta,result:elf.symbols.get("inspect_result").value,park:elf.symbols.get("park").value});
  assert.equal(built.project.hartCount,1);assert.equal(built.entry,elf.entry);assert.equal(built.project.linkerScript,linker);
  const restored=await readProjectArchive(projectArchive(p),p);
  assert.equal(restored.files["lesson.s"],p.files[0].source);assert.equal(restored.files["lab.ld"],linker);assert.deepEqual(restored.buildOptions,p.buildOptions);
 }
 const p=project(10000),unqualified=project(1);
 assert.equal(typedTimerScope(unqualified),null);
 assert.throws(()=>validateProjectRequest(unqualified,lesson,"run"),/DELTA 0, 100, 10000 or 100000/);
 assert.deepEqual(validateProjectRequest(unqualified,lesson,"assemble"),unqualified);
 assert.deepEqual(validateProjectRequest(unqualified,lesson,"link"),unqualified);
 const linked=await linkProject(await assembleProject(unqualified,assets,factories));
 assert.equal(linked.timerScope,undefined);assert.equal(linked.program,unqualified.files[0].source);
 assert.throws(()=>validateProjectRequest(p,{...lesson,typedTimerReference:false},"run"),/not yet qualified/);
 assert.throws(()=>validateProjectRequest({...p,buildOptions:{...p.buildOptions,hartCount:2}},lesson,"run"),/one-hart timer polling/);
 const changedLinker={...p,files:[p.files[0],{name:"lab.ld",source:linker+"\n/* learner note */\n"}]};
 assert.equal(typedTimerScope(changedLinker),null);
 assert.deepEqual(validateProjectRequest(changedLinker,lesson,"link"),changedLinker);
 const normalized={...p,files:p.files.map(f=>({...f,source:f.source.replaceAll("\n","\r\n")}))};
 assert.deepEqual(typedTimerScope(normalized),{delta:10000});
});
