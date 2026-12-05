// Copyright © 2026 Christopher Snow
// Ordinary authorized one-hart timer source/linker validation and actual ELF.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {typedTimerInterruptScope} from "../site/course/timer-typed-scope.js";
import {validateProjectRequest,assembleProject,linkProject} from "../site/course/project-builder.js";
import {readElf} from "../site/course/elf.js";
import {assets,factories} from "../tools/course-runner.js";
const read=(id,n)=>readFile(new URL("../content/chapter-12/"+id+"/"+n,import.meta.url),"utf8");
const lesson=id=>({id,kind:"program",language:"asm",target:"bare-metal",typedTimerInterruptReference:true});
const profile=(source,linker)=>({entry:"lesson.s",files:[{name:"lesson.s",source},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
test("ordinary approved timer handler and counter profiles bind actual linked stack/handler/return",async()=>{
 const trap="trap-save-restore",counter="uart-timer-counter";
 const [t,c,l]=await Promise.all([read(trap,"lesson.s"),read(counter,"lesson.s"),read(trap,"lab.ld")]);
 for(const delta of [1000,10000,100000]){
  const cases=[...["0x1234,0x5678","7,9","-1,0"].map(pair=>{const [a,b]=pair.split(",");return {id:trap,scope:{kind:"trap",delta,sentinels:[a,b]},source:t.replace("DELTA,10000","DELTA,"+delta).replace("li t0,0x1234","li t0,"+a).replace("li t1,0x5678","li t1,"+b)};}),
   ...[0,1,3,5,9].map(count=>({id:counter,scope:{kind:"counter",delta,count},source:c.replace("DELTA,10000","DELTA,"+delta).replace("COUNT,3","COUNT,"+count)}))];
  for(const v of cases){
   const p=profile(v.source,l);assert.deepEqual(typedTimerInterruptScope(p),v.scope);assert.deepEqual(validateProjectRequest(p,lesson(v.id),"run"),p);
   const built=await linkProject(await assembleProject(p,assets,factories)),elf=readElf(built.elf),s=built.timerInterruptScope;
   assert.ok(s);assert.equal(s.kind,v.scope.kind);assert.equal(s.delta,delta);assert.equal(s.result,elf.symbols.get("inspect_result").value);assert.equal(s.handler,elf.symbols.get("handler").value);assert.equal(s.park,elf.symbols.get("park").value);
   assert.equal(s.stackTop,elf.symbols.get("stack_top").value);assert.equal(s.stackBottom,elf.symbols.get("stack_bottom").value);
   assert.equal(s.stackTop-s.stackBottom,4096);assert.equal(s.stackTop%16,0);assert.equal(built.project.hartCount,1);
  }
 }
 const both=t.replaceAll("li t0,0x1234","li t0,7").replaceAll("li t1,0x5678","li t1,9");
 assert.deepEqual(typedTimerInterruptScope(profile(both,l)),{kind:"trap",delta:10000,sentinels:["7","9"]});
 assert.equal(typedTimerInterruptScope(profile(both.replace("li t1,9","li t1,8"),l)),null);
 // Benign out-of-scope input, never executed; editing/build/export remain possible.
 const unqualified=profile(c.replace("COUNT,3","COUNT,2"),l);
 assert.equal(typedTimerInterruptScope(unqualified),null);
 assert.throws(()=>validateProjectRequest(unqualified,lesson(counter),"run"),/approved ordinary sentinel\/count/);
 assert.deepEqual(validateProjectRequest(unqualified,lesson(counter),"link"),unqualified);
 const linked=await linkProject(await assembleProject(unqualified,assets,factories));
 assert.equal(linked.timerInterruptScope,undefined);assert.equal(linked.program,unqualified.files[0].source);
 const p=profile(t,l);
 assert.throws(()=>validateProjectRequest(p,lesson(counter),"run"),/approved ordinary sentinel\/count/);
 assert.throws(()=>validateProjectRequest(p,{...lesson(trap),typedTimerInterruptReference:false},"run"),/not yet qualified/);
});
