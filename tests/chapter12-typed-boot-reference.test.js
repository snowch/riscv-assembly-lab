// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {typedBootSource} from "../site/course/boot-typed-scope.js";
import {validateProjectRequest,assembleProject,linkProject} from "../site/course/project-builder.js";
import {assets,factories} from "../tools/course-runner.js";
const read=n=>readFile(new URL("../content/chapter-12/boot-print/"+n,import.meta.url),"utf8");
test("ordinary typed 12.1 source and actual linked one-hart artifacts",async()=>{
 const source=await read("lesson.s"),linker=await read("lab.ld");
 const project={entry:"lesson.s",files:[{name:"lesson.s",source},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}};
 const lesson={id:"boot-print",kind:"program",language:"asm",target:"bare-metal",baremetalReference:true,typedBootReference:true,projectDrafts:{explore:project}};
 for(const message of ['.ascii "Hello, UART!\\n"','.ascii "A\\n"','.ascii ""','.ascii "RV64\\n"','.byte 0x41,0x0a']){
  const p={...project,files:[{name:"lesson.s",source:source.replace(/^msg:.*$/m,"msg: "+message)},project.files[1]]};
  assert.equal(typedBootSource(p,lesson),true);assert.deepEqual(validateProjectRequest(p,lesson,"run"),p);
  const built=await linkProject(await assembleProject(p,assets,factories));assert.equal(built.project.hartCount,1);assert.equal(built.entry,0x80000000);assert.ok(built.park);
 }
 assert.throws(()=>validateProjectRequest({...project,buildOptions:{...project.buildOptions,hartCount:2}},lesson,"run"),/one-hart UART reference/);
});
