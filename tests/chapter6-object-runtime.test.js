// Copyright © 2026 Christopher Snow
import assert from "node:assert/strict";
import {test} from "node:test";
import {execute} from "../tools/course-runner.js";
import {readElf} from "../site/course/elf.js";
import {registerIndex} from "../site/course/model.js";
import {observedBytes} from "../site/course/debugging.js";
import {u,bytes,regs,memory,step,trace} from "./fixtures/chapter6-runtime.js";
import {files,folderSource,buildProject,compileProjects,linkObjects,symbol,relocations,segments,instruction,hash,defaultScript} from "./fixtures/chapter6-project.js";
import * as C from "./fixtures/chapter6-cases.js";
const r=(vm,n)=>vm.read_register(registerIndex(n));
const doubleFiles=folder=>files(folder,["start.s","double.s"]);
const changeInput=(s,v)=>s.replace(/input: \.dword -?\d+/m,"input: .dword "+v);
const look=(elf,name)=>elf.sections.find(s=>s.name===name);
const binding=s=>s.info>>4;
async function observe(b,start,fn){
 const at=typeof start==="bigint"?start:symbol(b,start),result=execute(b.elf,{debugEntry:at});assert.ok(result.paused);
 const vm=result.vm;try{assert.equal(vm.read_pc(),at);fn(vm,b);
  let out=result.output;for(let i=0;i<1200&&!out.includes("\n__COURSE_DONE__");i++){vm.run_cycles(100000);for(let c;(c=vm.get_output())!==0;)if(c!==13)out+=String.fromCharCode(c);}
  assert.match(out.replaceAll("\r",""),/workbench; echo __COURSE_DONE__\n__COURSE_DONE__/);assert.doesNotMatch(out,/usertrap\(\)/);
 }finally{vm.free();}
}
function dataObjects(b){
 const start=readElf(b.objects["start.o"]),double=readElf(b.objects["double.o"]);
 assert.equal(start.view.getUint16(16,true),1);assert.equal(double.view.getUint16(16,true),1);
 assert.ok(look(start,".text").size);assert.equal(look(start,".data").size,8);assert.equal(look(start,".bss").type,8);
 assert.equal(start.symbols.get("double_value").section,0);assert.equal(binding(start.symbols.get("double_value")),1);
 assert.ok(double.symbols.get("double_value").section);assert.equal(binding(double.symbols.get("double_value")),1);
 assert.equal(binding(start.symbols.get("input")),0);assert.equal(binding(start.symbols.get("scratch")),0);
 assert.ok(relocations(b.objects["start.o"]).some(x=>x.section===".text"&&[18,19].includes(x.type)&&x.symbol==="double_value"));
 assert.equal(readElf(b.elf).view.getUint16(16,true),2);
}
test("6.1 real two source identities, sections, symbols and scratch bytes across fresh inputs",async()=>{
 const p=await doubleFiles("directives-sections-symbols");
 for(const [input,expected] of C.doubling){
  const project={...p,"start.s":changeInput(p["start.s"],input)},b=await buildProject(project);dataObjects(b);assert.deepEqual(b.manifest.files,Object.fromEntries(Object.entries(project).map(([n,s])=>[n,hash(s)])));
  const end=symbol(b,"inspect_result"),store=end-4n,S=symbol(b,"scratch"),A=symbol(b,"input"),F=symbol(b,"double_value");
  await observe(b,"_start",vm=>{let seen=0;trace(vm,end,pc=>{if(pc===F){regs(vm,{a0:input});seen++;}if(pc===store){regs(vm,{s1:expected,t1:S});memory(vm,S,bytes(0));}});assert.equal(seen,1);memory(vm,S,bytes(expected));memory(vm,A,bytes(input));});
 }
 const bad={...p,"double.s":await folderSource("directives-sections-symbols","double-exercise.s")};
 const b=await buildProject(bad);await observe(b,"inspect_result",vm=>regs(vm,{s1:21}));
});
test("6.2 actual unresolved ET_REL symbol, link errors and renamed triple recovery",async()=>{
 const p=await doubleFiles("object-unresolved-symbols");
 for(const [filename,pattern] of [["start-missing.s",/undefined reference.*double_missing/],["start-exercise.s",/undefined reference.*multiply_value/]]){
  const bad={...p,"start.s":await folderSource("object-unresolved-symbols",filename)},o=await compileProjects(bad);
  const external=filename==="start-missing.s"?"double_missing":"multiply_value";assert.equal(readElf(o.objects["start.o"]).symbols.get(external).section,0);
  await assert.rejects(linkObjects(o.objects),pattern);
 }
 let o=await compileProjects({...p,"double.s":await folderSource("object-unresolved-symbols","double-local.s")});assert.equal(binding(readElf(o.objects["double.o"]).symbols.get("double_value")),0);await assert.rejects(linkObjects(o.objects),/undefined reference.*double_value/);
 const duplicate={...p,"start.s":p["start.s"]+"\n.text\n.globl double_value\ndouble_value:\n    ret\n"};o=await compileProjects(duplicate);await assert.rejects(linkObjects(o.objects),/multiple definition.*double_value/);
 const ref=await buildProject(p);await observe(ref,"inspect_result",vm=>regs(vm,{s1:42}));
 const triple=await files("object-unresolved-symbols",["start-triple.s","triple.s"]);
 for(const [input,result] of C.triple){
  const b=await buildProject({"start.s":changeInput(triple["start-triple.s"],input),"double.s":triple["triple.s"]});assert.equal(readElf(b.objects["start.o"]).symbols.get("triple_value").section,0);assert.ok(readElf(b.objects["double.o"]).symbols.get("triple_value").section);await observe(b,"inspect_result",vm=>regs(vm,{s1:result}));
 }
});
function checkPair(b,P,A){
 const hi=instruction(b.elf,P),lo=instruction(b.elf,P+4n),D=A-P,H=(D+2048n)>>12n,L=D-(H<<12n);
 assert.equal(hi&0x7f,0x17);assert.equal(lo&0x7f,0x13);assert.equal((hi>>>7)&31,5);assert.equal((lo>>>7)&31,5);assert.equal((lo>>>15)&31,5);
 assert.equal(BigInt.asIntN(20,BigInt(hi>>>12)),H);assert.equal(BigInt.asIntN(12,BigInt(lo>>>20)),L);assert.ok(L>=-2048n&&L<=2047n);
 return {H,L,D};
}
test("6.3 actual high/low relocation records, linked pair and live value after steps",async()=>{
 const p=await files("pc-relative-relocations",["start.s","data.s"]);
 for(const [padding,value,exact] of [[0,37,true],...C.relocation]){
  const project=exact?p:{...p,"data.s":p["data.s"].replace("item: .dword 37",`    .space ${padding}\nitem: .dword ${value}`)},b=await buildProject(project),P=symbol(b,"anchor"),A=symbol(b,"item");
  const rel=relocations(b.objects["start.o"]).filter(x=>x.section===".text");assert.ok(rel.some(x=>x.offset===0n&&x.type===23&&x.symbol==="item"));assert.ok(rel.some(x=>x.offset===4n&&x.type===24&&x.symbol==="anchor"));
  const {H,L,D}=checkPair(b,P,A);assert.equal(b.manifest.files["data.s"],hash(project["data.s"]));
  console.log("RELOCATION",JSON.stringify({padding,value,P:String(P),A:String(A),D:String(D),H:String(H),L:String(L),data:b.manifest.files["data.s"],elf:b.manifest.elf}));
  await observe(b,P,vm=>{step(vm);regs(vm,{t0:P+(H<<12n)});assert.equal(vm.read_pc(),P+4n);step(vm);regs(vm,{t0:A});assert.equal(vm.read_pc(),P+8n);step(vm);regs(vm,{s1:value,t0:A});memory(vm,A,bytes(value));});
 }
 const bad={...p,"start.s":await folderSource("pc-relative-relocations","start-exercise.s")};
 const o=await compileProjects(bad);await assert.rejects(linkObjects(o.objects),/dangerous relocation|missing matching|%pcrel_lo/);
 const recovered=await buildProject(p);await observe(recovered,"inspect_result",vm=>regs(vm,{s1:37,t0:symbol(recovered,"item")}));
});
test("6.3 explicit link-only exact low sign boundary and negative displacement",async()=>{
 const s=await folderSource("pc-relative-relocations","start.s");
 // Link-only tests use a byte definition; the LD in start.s is NEVER executed.
 const data=".data\n.globl item\nitem: .byte 1\n";
 for(const [address,D,H,L] of [["0x107ff",2047n,0n,2047n],["0x10800",2048n,1n,-2048n],["0xf800",-2048n,0n,-2048n],["0xf7ff",-2049n,-1n,2047n]]){
  const sections=D<0n?`. = ${address}; .data : { *(.data) } . = 0x10000; .text : { *(.text) }`:`. = 0x10000; .text : { *(.text) } . = ${address}; .data : { *(.data) }`;
  const layout=`OUTPUT_ARCH(riscv)\nENTRY(_start)\nSECTIONS { ${sections} }\n`;
  const b=await buildProject({"start.s":s,"data.s":data,"layout.ld":layout});const got=checkPair(b,symbol(b,"anchor"),symbol(b,"item"));assert.equal(symbol(b,"item"),BigInt(address));assert.equal(got.D,D);assert.equal(got.H,H);assert.equal(got.L,L);
  console.log("LINK_ONLY_RELOCATION",JSON.stringify({item:address,D:String(got.D),H:String(got.H),L:String(got.L)}));
 }
});
test("6.4 same object bytes, explicit link relaxation, real differing returns plus source norelax",async()=>{
 const p=await files("linker-relaxation",["start.s","increment.s"]);
 const exercise=await folderSource("linker-relaxation","increment-exercise.s");
 for(const [value,result,increment] of [[7,8,p["increment.s"]],...C.decrement.map(([v,r])=>[v,r,exercise])]){
  const project={"start.s":p["start.s"].replace("li a0,7","li a0,"+value),"increment.s":increment},o=await compileProjects(project);
  assert.ok(relocations(o.objects["start.o"]).some(x=>x.section===".text"&&x.type===51));
  const objectHashes=Object.fromEntries(Object.entries(o.objects).map(([n,bytes])=>[n,hash(bytes)])),identities=[];
  for(const relax of [false,true]){
   const b=await linkObjects(o.objects,{relax}),P=symbol(b,"call_site"),R=symbol(b,"return_here"),F=symbol(b,"increment");
   assert.equal(R-P,relax?4n:8n);assert.equal(instruction(b.elf,P)&0x7f,relax?0x6f:0x17);if(!relax)assert.equal(instruction(b.elf,P+4n)&0x7f,0x67);
   let actualRa,returnPc;await observe(b,P,vm=>{const S=r(vm,"sp");step(vm);if(!relax)step(vm);assert.equal(vm.read_pc(),F);regs(vm,{ra:R,a0:value,sp:S});actualRa=r(vm,"ra");step(vm);step(vm);assert.equal(vm.read_pc(),R);returnPc=vm.read_pc();regs(vm,{a0:result,sp:S});step(vm);regs(vm,{s1:result});});
   assert.deepEqual(Object.fromEntries(Object.entries(o.objects).map(([n,bytes])=>[n,hash(bytes)])),objectHashes);
   const elf=hash(b.elf);identities.push(elf);console.log("RELAXATION",JSON.stringify({value,relax,objectHashes,elf,width:Number(R-P),returnHere:String(R),actualRa:String(actualRa),returnPc:String(returnPc)}));
  }
  assert.notEqual(identities[0],identities[1]);
 }
 const noRelax={...p,"start.s":await folderSource("linker-relaxation","start-norelax.s")};const b=await buildProject(noRelax,{relax:true});
 assert.ok(!relocations(b.objects["start.o"]).some(x=>x.section===".text"&&x.type===51));assert.equal(symbol(b,"return_here")-symbol(b,"call_site"),8n);
 await observe(b,"inspect_result",vm=>regs(vm,{s1:8}));
});
test("6.5 both exact authored ELF projects plus fresh section/segment and actual SD pre/post bytes",async()=>{
 const p=await doubleFiles("elf-headers-segments"),exercise={...p,"start.s":await folderSource("elf-headers-segments","start-exercise.s")};
 const projects=[["starter",8,21,42,p],["exercise",24,21,42,exercise],...C.scratch.map(([size,input,expected])=>["fresh",size,input,expected,{...p,"start.s":changeInput(p["start.s"],input).replace("scratch: .zero 8","scratch: .zero "+size).replace("sd s1,0(t1)","sd s1,"+(size-8)+"(t1)") }])];
 for(const [kind,size,input,expected,project] of projects){
  const b=await buildProject(project),elf=readElf(b.elf),S=symbol(b,"scratch"),end=symbol(b,"inspect_result"),store=end-4n,word=instruction(b.elf,store);
  assert.equal(word&0x7f,0x23);assert.equal((word>>>12)&7,3); // actual linked SD
  assert.equal((word>>>15)&31,6);assert.equal((word>>>20)&31,9);
  assert.equal(BigInt.asIntN(12,BigInt(((word>>>25)<<5)|((word>>>7)&31))),BigInt(size-8));
  assert.deepEqual(b.manifest.files,Object.fromEntries(Object.entries(project).map(([n,text])=>[n,hash(text)])));
  assert.equal(elf.entry,Number(symbol(b,"_start")));assert.equal(elf.view.getUint16(16,true),2);assert.equal(look(elf,".bss").type,8);assert.equal(look(elf,".bss").size,size);
  const seg=segments(b.elf).find(x=>x.type===1&&S>=x.vaddr&&S+BigInt(size)<=x.vaddr+x.memsz);assert.ok(seg);assert.ok(seg.memsz>seg.filesz);assert.ok(S>=seg.vaddr+seg.filesz);
  let before,after;await observe(b,"_start",vm=>{memory(vm,S,Array(size).fill(0));trace(vm,store,()=>{});regs(vm,{s1:expected,t1:S});before=observedBytes(vm,S,size);assert.deepEqual(before,Array(size).fill(0));step(vm);assert.equal(vm.read_pc(),end);after=observedBytes(vm,S,size);assert.deepEqual(after,[...Array(size-8).fill(0),...bytes(expected)]);});
  console.log("ELF_SCRATCH",JSON.stringify({kind,size,input,expected,files:b.manifest.files,elf:b.manifest.elf,store:String(store),word:word.toString(16),scratch:String(S),before,after,segment:{offset:String(seg.offset),vaddr:String(seg.vaddr),filesz:String(seg.filesz),memsz:String(seg.memsz)}}));
  const corrupt=b.elf.slice();corrupt[0]=0;assert.throws(()=>readElf(corrupt),/Expected a little-endian ELF64 RISC-V image/);
 }
 assert.notEqual(hash(p["start.s"]),hash(exercise["start.s"]));
});
test("6.6 explicit script with actual mapped RX/RW segments and safe data-base edits",async()=>{
 const p=await files("linker-scripts-placement",["start.s","layout.ld"]);
 const exercise={...p,"layout.ld":await folderSource("linker-scripts-placement","layout-exercise.ld")};
 for(const [base,value,exact] of [["0x12000",19,p],["0x14000",19,exercise],...C.script]){
  const project=exact??{"start.s":p["start.s"].replace("value: .dword 19","value: .dword "+value),"layout.ld":p["layout.ld"].replace("0x12000",base)},b=await buildProject(project),A=BigInt(base),B=A+8n;
  assert.equal(symbol(b,"_start"),0x10000n);assert.equal(symbol(b,"value"),A);assert.equal(symbol(b,"buffer"),B);assert.equal(BigInt(readElf(b.elf).entry),0x10000n);
  const load=segments(b.elf).filter(x=>x.type===1);assert.deepEqual(load.map(x=>[x.vaddr,x.flags]),[[0x10000n,5],[A,6]]);assert.ok(load.every(x=>x.vaddr%4096n===0n&&x.align===4096n));assert.deepEqual([load[1].filesz,load[1].memsz],[8n,24n]);
  let before,after,t0,t1;await observe(b,"before_store",vm=>{regs(vm,{s1:value,t0:A,t1:B});t0=r(vm,"t0");t1=r(vm,"t1");before=observedBytes(vm,B,16);assert.deepEqual(before,Array(16).fill(0));step(vm);after=observedBytes(vm,B,16);assert.deepEqual(after,[...bytes(value),...bytes(0)]);});
  console.log("PLACEMENT",JSON.stringify({base,value,files:b.manifest.files,elf:b.manifest.elf,t0:String(t0),t1:String(t1),before,after}));
 }
 const bad={...p,"layout.ld":p["layout.ld"].replace("0x12000","0x10008")};const o=await compileProjects(bad);await assert.rejects(linkObjects(o.objects,{script:bad["layout.ld"],scriptName:"layout.ld"}),/overlap/);
 const repaired=await buildProject(exercise);await observe(repaired,"before_store",vm=>{regs(vm,{s1:19,t0:0x14000,t1:0x14008});memory(vm,0x14008n,Array(16).fill(0));step(vm);memory(vm,0x14008n,[...bytes(19),...bytes(0)]);});
});
