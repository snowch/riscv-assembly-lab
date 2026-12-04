// Copyright © 2026 Christopher Snow
// The four approved additional ordinary UART inputs, linked but not executed here.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {typedStorageScope} from "../site/course/baremetal-storage-scope.js";
import {validateProjectRequest,assembleProject,linkProject} from "../site/course/project-builder.js";
import {assets,factories} from "../tools/course-runner.js";
const read=n=>readFile(new URL("../content/chapter-12/mmio-poll/"+n,import.meta.url),"utf8");
const lesson={id:"mmio-poll",kind:"program",language:"asm",target:"bare-metal",typedStorageReference:true};
test("12.4 approved fresh ordinary UART inputs and exact linked polling instructions",async()=>{
 const [source,linker]=await Promise.all([read("lesson.s"),read("lab.ld")]);
 const project=byte=>({entry:"lesson.s",files:[{name:"lesson.s",source:source.replace("li a0,65","li a0,"+byte)},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
 for(const byte of [66,48,90,32]){
  const p=project(byte);assert.deepEqual(typedStorageScope(p),{kind:"uart"});
  assert.deepEqual(validateProjectRequest(p,lesson,"run"),p);
  const built=await linkProject(await assembleProject(p,assets,factories)),s=built.storageScope;
  assert.equal(s.kind,"uart");assert.equal(s.mask,s.lsr+4);assert.equal(s.branch,s.mask+4);assert.equal(s.write,s.branch+4);assert.equal(built.program,p.files[0].source);
 }
 // Benign currently unsupported text stays build/export only; no CPU run.
 const outside=project(67);assert.equal(typedStorageScope(outside),null);
 assert.throws(()=>validateProjectRequest(outside,lesson,"run"),/approved ordinary inputs/);
 assert.deepEqual(validateProjectRequest(outside,lesson,"link"),outside);
});
