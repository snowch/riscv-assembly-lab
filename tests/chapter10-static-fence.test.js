// Copyright © 2026 Christopher Snow
// Static approved source and read-only linked instruction evidence.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {assets,factories} from "../tools/course-runner.js";
import {linkProject,assembleProject,validateProjectRequest} from "../site/course/project-builder.js";
import {staticFenceProject} from "../site/course/static-fence.js";
import {readElf} from "../site/course/elf.js";
const read=n=>readFile(new URL("../content/chapter-10/fence-i-local/"+n,import.meta.url),"utf8");
const lesson={id:"fence-i-local",kind:"program",language:"asm",target:"bare-metal",staticFenceReference:true};
const profile=(source,linker)=>({entry:"lesson.s",files:[{name:"lesson.s",source},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
test("approved static 10.7 fresh builds retain actual linked fence and functions; held checkpoint",async()=>{
 const starter=await read("lesson.s"),linker=await read("lab.ld");
 for(const v of [9,5,-1]){
  const p=profile(starter.replace("addi a0,x0,9","addi a0,x0,"+v),linker);
  assert.equal(staticFenceProject(p),true);assert.deepEqual(validateProjectRequest(p,lesson,"run"),p);
  const b=await linkProject(await assembleProject(p,assets,factories)),elf=readElf(b.elf);
  assert.equal(b.staticFence.result,elf.symbols.get("inspect_result").value);assert.equal(b.park,b.staticFence.result);
  assert.equal(b.staticFence.first,elf.symbols.get("first").value);assert.equal(b.staticFence.second,elf.symbols.get("second").value);
  assert.match(b.staticFence.rows.fence.text,/fence\.i/i);
  assert.equal(b.project.hartCount,1);
 }
 const p=profile(starter,linker);
 assert.throws(()=>validateProjectRequest({...p,buildOptions:{...p.buildOptions,hartCount:2}},lesson,"run"),/static one-hart/);
 assert.throws(()=>validateProjectRequest(profile(starter.replace("addi a0,x0,9","addi a0,x0,8"),linker),lesson,"run"),/static one-hart/);
});
