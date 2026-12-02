// Copyright © 2026 Christopher Snow
// Independent native GNU rebuild/inspection and QEMU Linux comparison. Explicit
// separate Linux epilogue; the exact xv6 build is never executed as Linux.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp,rm,writeFile,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {readElf} from "../../site/course/elf.js";
import {files,folderSource,buildProject,relocations,segments,defaultScript,hash} from "./chapter6-project.js";
import {bytes} from "./chapter6-runtime.js";
import * as C from "./chapter6-cases.js";
const directory=await mkdtemp(join(tmpdir(),"riscv6-native-")),prefix=process.env.RISCV_NATIVE_PREFIX??"riscv64-linux-gnu-",cc=process.env.RISCV_NATIVE_CC??prefix+"gcc",qemu=process.env.RISCV_QEMU??"qemu-riscv64";
let wasmRuns=0,nativeRuns=0,inspections=0;
const call=(tool,args)=>{const r=spawnSync(tool,args,{cwd:directory,encoding:"utf8",timeout:15000});if(r.error)throw r.error;assert.equal(r.status,0,tool+" "+args.join(" ")+"\n"+r.stderr);return r.stdout;};
const tool=(name,args)=>call(prefix+name,args);
const hex=x=>BigInt("0x"+x);
function inspect(bytes,path){
 const elf=readElf(bytes),out=tool("readelf",["-W","-h","-S","-l","-s","-r",path]);
 assert.match(out,/Class:\s+ELF64/);assert.match(out,/little endian/);assert.match(out,/Machine:\s+RISC-V/);
 const type=elf.view.getUint16(16,true);assert.match(out,type===1?/Type:\s+REL/:/Type:\s+EXEC/);
 assert.equal(BigInt(out.match(/Entry point address:\s+(0x[\da-f]+)/i)[1]),BigInt(elf.entry));
 for(const s of elf.sections.filter(x=>[".text",".data",".bss"].includes(x.name))){
  const line=out.split("\n").find(l=>new RegExp("\\]\\s+"+s.name.replace(".","\\.")+"\\s+").test(l));assert.ok(line);
  const m=line.match(/\]\s+\S+\s+(\S+)\s+([\da-f]+)\s+([\da-f]+)\s+([\da-f]+)\s+[\da-f]+\s+([A-Z]+)/);
  assert.equal(m[1],s.type===8?"NOBITS":"PROGBITS");assert.deepEqual(m.slice(2,5).map(hex),[s.address,s.offset,s.size].map(BigInt));const flags=(m[5].includes("W")?1:0)|(m[5].includes("A")?2:0)|(m[5].includes("X")?4:0);assert.equal(flags,s.flags&7);
 }
 for(const [name,sym] of elf.symbols){
  if(!["_start","inspect_result","double_value","triple_value","input","scratch","item","anchor","increment","return_here","value","buffer","calculate","add_pair","counted_total"].includes(name))continue;
  const line=out.split("\n").find(l=>l.trimEnd().endsWith(" "+name)&&/^\s*\d+:/.test(l));assert.ok(line,name);
  const m=line.match(/^\s*\d+:\s+([\da-f]+)\s+\d+\s+\S+\s+(LOCAL|GLOBAL|WEAK)\s+\S+\s+(\S+)\s+/i);assert.ok(m,line);
  assert.equal(hex(m[1]),BigInt(sym.value));assert.equal(m[2],["LOCAL","GLOBAL","WEAK"][sym.info>>4]);assert.equal(m[3],sym.section===0?"UND":String(sym.section));
 }
 const loads=out.split("\n").filter(l=>/^\s*LOAD\s/.test(l)).map(l=>{
  const m=l.match(/LOAD\s+(0x[\da-f]+)\s+(0x[\da-f]+)\s+(0x[\da-f]+)\s+(0x[\da-f]+)\s+(0x[\da-f]+)\s+([RWE ]+)\s+(0x[\da-f]+)/i);
  assert.ok(m);const flags=(m[6].includes("R")?4:0)|(m[6].includes("W")?2:0)|(m[6].includes("E")?1:0);return [...m.slice(1,6).map(BigInt),flags,BigInt(m[7])];
 });
 assert.deepEqual(loads,segments(bytes).filter(x=>x.type===1).map(x=>[x.offset,x.vaddr,x.paddr,x.filesz,x.memsz,x.flags,x.align]));
 if(type===1){
  const block=out.match(/Relocation section '\.rela\.text'[^\n]*\n([^]*?)(?=\nRelocation section|\nSymbol table|$)/)?.[1]??"";
  const rows=block.split("\n").map(l=>l.match(/^([\da-f]+)\s+([\da-f]+)\s+R_RISCV_/i)).filter(Boolean).map(m=>[hex(m[1]),Number(hex(m[2])&0xffffffffn)]);
  assert.deepEqual(rows,relocations(bytes).filter(x=>x.section===".text").map(x=>[x.offset,x.type]));
 }
 inspections++;
 return out;
}
async function nativeBuild(project,relax=false){
 for(const [n,s] of Object.entries(project))await writeFile(join(directory,n),s);
 const script=project["layout.ld"]?"layout.ld":"user.ld";if(script==="user.ld")await writeFile(join(directory,script),defaultScript);
 const objects=[];
 for(const n of Object.keys(project).filter(n=>/\.[cs]$/.test(n))){
  const obj=n.replace(/\.[cs]$/,".o");objects.push(obj);
  if(n.endsWith(".s"))tool("as",["-march=rv64gc","-mabi=lp64d","-mno-relax","-g",n,"-o",obj]);
  else call(cc,["-march=rv64g","-mabi=lp64d","-mno-relax","-ffreestanding","-fno-common","-c",n,"-o",obj]);
  const actual=await readFile(join(directory,obj));inspect(actual,obj);assert.ok(tool("objdump",["-dr",obj]).includes("file format elf64-littleriscv"));
 }
 tool("ld",[relax?"--relax":"--no-relax","--require-defined=_start","-T",script,...objects,"-o","native.elf"]);
 const result=await readFile(join(directory,"native.elf"));inspect(result,"native.elf");assert.match(tool("objdump",["-d","native.elf"]),/<_start>:/);
 return result;
}
async function wasmInspect(project,relax=false){
 const result=await buildProject(project,{relax});
 for(const [n,b] of Object.entries(result.objects)){const path="wasm-"+n;await writeFile(join(directory,path),b);inspect(b,path);assert.match(tool("objdump",["-dr",path]),/file format elf64-littleriscv/);}
 await writeFile(join(directory,"wasm.elf"),result.elf);inspect(result.elf,"wasm.elf");assert.match(tool("objdump",["-d","wasm.elf"]),/<_start>:/);
 return result;
}
const exit=/    li a0,0\n    li a7,2\n    ecall\n/;
function linuxProject(project,regs={},mem={}){
 const code=[];
 for(const [r,v] of Object.entries(regs))code.push(`    li a4,${v}\n    bne ${r},a4,chapter6_bad`);
 for(const [label,value] of Object.entries(mem)){
  code.push(`    la a4,${label}`);
  value.forEach((v,i)=>code.push(`    lbu a5,${i}(a4)\n    li a6,${v}\n    bne a5,a6,chapter6_bad`));
 }
 const epilogue=[...code,"    li a0,0","    j chapter6_exit","chapter6_bad:","    li a0,1","chapter6_exit:","    li a7,93","    ecall",""].join("\n");
 assert.match(project["start.s"],exit);return {...project,"start.s":project["start.s"].replace(exit,()=>epilogue)};
}
async function check(project,regs,mem={},relax=false,inspectExact=false){
 if(inspectExact){await wasmInspect(project,relax);await nativeBuild(project,relax);}
 const linux=linuxProject(project,regs,mem),w=await buildProject(linux,{relax});await writeFile(join(directory,"wasm-linux.elf"),w.elf,{mode:0o755});call(qemu,["wasm-linux.elf"]);wasmRuns++;
 await nativeBuild(linux,relax);call(qemu,["native.elf"]);nativeRuns++;
}
const change=(s,v)=>s.replace(/input: \.dword -?\d+/,"input: .dword "+v);
const inputs=(s,a,b)=>s.replace(/li a0,-?\d+/,"li a0,"+a).replace(/li a1,-?\d+/,"li a1,"+b);
try{
 console.log(tool("as",["--version"]).split("\n")[0],tool("ld",["--version"]).split("\n")[0]);console.log(call(cc,["--version"]).split("\n")[0]);
 let p=await files("directives-sections-symbols",["start.s","double.s"]);
 for(const [input,expected] of C.doubling)await check({...p,"start.s":change(p["start.s"],input)},{s1:expected},{scratch:bytes(expected)},false,input===21);
 p=await files("object-unresolved-symbols",["start-triple.s","triple.s"]);
 for(const [input,expected] of C.triple)await check({"start.s":change(p["start-triple.s"],input),"triple.s":p["triple.s"]},{s1:expected},{scratch:bytes(expected)});
 p=await files("pc-relative-relocations",["start.s","data.s"]);
 await check(p,{s1:37},{},false,true);
 for(const [pad,value] of C.relocation)await check({...p,"data.s":p["data.s"].replace("item: .dword 37",`    .space ${pad}\nitem: .dword ${value}`)},{s1:value},{},false,pad===8);
 p=await files("linker-relaxation",["start.s","increment.s"]);
 for(const [input,result,inc] of [[7,8,1],...C.decrement.map(([v,r])=>[v,r,-1])])for(const relax of [false,true])await check({"start.s":p["start.s"].replace("li a0,7","li a0,"+input),"increment.s":p["increment.s"].replace("addi a0,a0,1","addi a0,a0,"+inc)},{s1:result},{},relax,input===7);
 p=await files("elf-headers-segments",["start.s","double.s"]);
 await check(p,{s1:42},{scratch:bytes(42)},false,true);
 await check({...p,"start.s":await folderSource("elf-headers-segments","start-exercise.s")},{s1:42},{scratch:[...Array(16).fill(0),...bytes(42)]},false,true);
 for(const [size,input,expected] of C.scratch)await check({...p,"start.s":change(p["start.s"],input).replace("scratch: .zero 8","scratch: .zero "+size).replace("sd s1,0(t1)","sd s1,"+(size-8)+"(t1)")},{s1:expected},{scratch:[...Array(size-8).fill(0),...bytes(expected)]},false,true);
 p=await files("linker-scripts-placement",["start.s","layout.ld"]);
 await check(p,{s1:19},{buffer:[...bytes(19),...bytes(0)]},false,true);
 await check({...p,"layout.ld":await folderSource("linker-scripts-placement","layout-exercise.ld")},{s1:19},{buffer:[...bytes(19),...bytes(0)]},false,true);
 for(const [base,value] of C.script)await check({"start.s":p["start.s"].replace("value: .dword 19","value: .dword "+value),"layout.ld":p["layout.ld"].replace("0x12000",base)},{s1:value},{buffer:[...bytes(value),...bytes(0)]},false,true);
 p=await files("mixed-project-repair",["start.s","calculate.c","add.s"]);
 for(const [a,b,r] of C.mixed)await check({...p,"start.s":inputs(p["start.s"],a,b)},{s1:r},{},false,a===7);
 const folder="mixed-project-repair/counted-loop";
 p=await files(folder,["start.s","counted.c"]);
 const wrongLoop=p["counted.c"].replace("i < a","i <= a"),fixedLoop=wrongLoop.replace("i <= a","i < a");
 const wrongSum=await folderSource(folder,"counted-exercise.c"),fixedSum=await folderSource(folder,"counted-reference.c");
 await check(p,{s1:12},{},false,true);
 await check({...p,"counted.c":wrongLoop},{s1:15},{},false,true);
 for(const [a,b,correct,wrong,repaired] of C.countedLoop){
  const q={...p,"start.s":inputs(p["start.s"],a,b)};
  await check(q,{s1:correct});
  await check({...q,"counted.c":wrongLoop},{s1:wrong});
  await check({...q,"counted.c":fixedLoop},{s1:repaired});
 }
 await check({...p,"counted.c":wrongSum},{s1:6},{},false,true);
 await check({...p,"counted.c":fixedSum},{s1:10},{},false,true);
 for(const [a,correct,wrong] of C.countedSum){
  const q={...p,"start.s":inputs(p["start.s"],a,0)};
  await check({...q,"counted.c":wrongSum},{s1:wrong});
  await check({...q,"counted.c":fixedSum},{s1:correct});
 }
 await check({...p,"start.s":inputs(p["start.s"],5,7),"counted.c":fixedSum},{s1:15});
 p=await files("rebuild-exported-source",["start.s","calculate.c","add.s"]);
 for(const [a,b,r] of C.exported){
  const q={...p,"start.s":inputs(p["start.s"],a,b),"calculate.c":p["calculate.c"].replace("+3","+5")};await check(q,{s1:r},{},false,true);
 }
 console.log("Pinned WASM-linked Linux QEMU comparisons:",wasmRuns,"Independent native GNU/GCC-linked QEMU comparisons:",nativeRuns,"Independent real readelf/objdump artifact inspections:",inspections);
}finally{await rm(directory,{recursive:true,force:true});}
