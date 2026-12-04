// Copyright © 2026 Christopher Snow
// Ordinary scoped one-hart startup/placement/UART, actual typed ELF only.
import assert from "node:assert/strict";
import {test} from "node:test";
import {readFile} from "node:fs/promises";
import {typedStorageScope} from "../site/course/baremetal-storage-scope.js";
import {validateProjectRequest,assembleProject,linkProject} from "../site/course/project-builder.js";
import {readElf} from "../site/course/elf.js";
import {assets,factories} from "../tools/course-runner.js";
const read=(id,n)=>readFile(new URL("../content/chapter-12/"+id+"/"+n,import.meta.url),"utf8");
const lesson=id=>({id,kind:"program",language:"asm",target:"bare-metal",typedStorageReference:true});
const profile=(source,linker)=>({entry:"lesson.s",files:[{name:"lesson.s",source},{name:"lab.ld",source:linker}],buildOptions:{target:"bare-metal",hartCount:1,march:"rv64ima_zicsr_zifencei",mabi:"lp64",assemblerRelax:false,linkerRelax:false,linkerScript:"lab.ld"}});
const align=(l,d,b)=>{if(d!==null)l=l.replace(".data : { *(.data*) }",".data : { . = ALIGN("+d+"); *(.data*) }");if(b!==null)l=l.replace(".bss (NOLOAD) : { *(.bss*) *(COMMON) }",".bss (NOLOAD) : { . = ALIGN("+b+"); *(.bss*) *(COMMON) }");return l;};
test("ordinary scoped startup/placement/UART actual linked allocations and boundaries",async()=>{
 const a="startup-storage",b="linker-placement",c="mmio-poll";
 const [startup,placement,uart,linker]=await Promise.all([read(a,"lesson.s"),read(b,"lesson.s"),read(c,"lesson.s"),read(a,"lab.ld")]);
 const cases=["0x1122334455667788","0","-1","0x0102030405060708","0x8000000000000000"].map(image=>({id:a,scope:{kind:"startup",image},source:startup.replace("0x1122334455667788",image),linker}));
 for(const marker of ["0x123456789abcdef0","0","-1"])for(const [d,bss] of [[null,null],...[8,32,64,256].flatMap(n=>[[n,null],[null,n],[n,n]])])
  cases.push({id:b,scope:{kind:"placement",marker,dataAlignment:d,bssAlignment:bss},source:placement.replace("0x123456789abcdef0",marker),linker:align(linker,d,bss)});
 cases.push({id:c,scope:{kind:"uart"},source:uart,linker});
 for(const v of cases){
  const p=profile(v.source,v.linker);assert.deepEqual(typedStorageScope(p),v.scope);assert.deepEqual(validateProjectRequest(p,lesson(v.id),"run"),p);
  const built=await linkProject(await assembleProject(p,assets,factories)),elf=readElf(built.elf),s=built.storageScope;
  assert.ok(s,v.id+JSON.stringify(v.scope));assert.equal(s.kind,v.scope.kind);assert.equal(s.result,elf.symbols.get("inspect_result").value);
  assert.equal(s.stackTop,elf.symbols.get("stack_top").value);assert.equal(s.stackBottom,elf.symbols.get("stack_bottom").value);
  assert.equal(s.stackTop-s.stackBottom,4096);assert.equal(s.stackTop%16,0);assert.equal(built.project.hartCount,1);
  if(s.words)for(const w of s.words){assert.equal(w.address,elf.symbols.get(w.name).value);assert.equal(w.extent,8);assert.equal(w.address%8,0);}
  if(s.kind==="placement"){assert.equal(s.held,true);assert.equal(built.park,s.result);}
  else assert.equal(s.park,elf.symbols.get("park").value);
 }
 // Benign currently unsupported changes remain build/export only, no CPU.
 const unqualified=profile(uart.replace("li a0,65","li a0,67"),linker);
 assert.equal(typedStorageScope(unqualified),null);
 assert.throws(()=>validateProjectRequest(unqualified,lesson(c),"run"),/approved ordinary inputs/);
 assert.deepEqual(validateProjectRequest(unqualified,lesson(c),"link"),unqualified);
 const linked=await linkProject(await assembleProject(unqualified,assets,factories));
 assert.equal(linked.storageScope,undefined);assert.equal(linked.program,unqualified.files[0].source);
 assert.throws(()=>validateProjectRequest(profile(startup,linker),lesson(b),"run"),/approved ordinary inputs/);
 assert.throws(()=>validateProjectRequest(profile(startup,linker),{...lesson(a),typedStorageReference:false},"run"),/not yet qualified/);
});
