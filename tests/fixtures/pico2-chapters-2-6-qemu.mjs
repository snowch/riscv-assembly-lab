// Copyright © 2026 Christopher Snow
// Execute the actual shared RV32 source and supplied report adapter on an
// independent RV32 CPU. The test-only Linux I/O shim is NOT RP2350 firmware
// or a physical USB test. It exits after the first complete serial report.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFile,writeFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {tool} from "../../tools/node-toolchain.js";
import {sharedPicoSource} from "../../site/pico2/shared-source.js";
import {picoProjectSource} from "../../site/pico2/project-source.js";
const root=new URL("../../",import.meta.url), read=path=>readFile(new URL(path,root),"utf8");
const as=await tool("as"),ld=await tool("ld");
const asWasm=await readFile(new URL("site/vendor/binutils/as-new.wasm",root));
const ldWasm=await readFile(new URL("site/vendor/binutils/ld-new.wasm",root));
const contracts=JSON.parse(await read("content/pico2/companions.json"));
const qemu=process.env.RISCV_QEMU32||"qemu-riscv32";
const temp=await mkdtemp(join(tmpdir(),"pico2-rv32-"));
const shim=`
.text
.globl _test_start
_test_start:
    call main
    li a0,1
    li a7,93
    ecall
.globl stdio_init_all
stdio_init_all:
    ret
.globl stdio_put_string
stdio_put_string:
    addi sp,sp,-16
    sw a2,0(sp)
    mv t0,a0
    mv t1,a1
    bgez t1,1f
    li t1,0
0:
    add t2,t0,t1
    lbu t2,0(t2)
    beqz t2,1f
    addi t1,t1,1
    j 0b
1:
    sw t1,4(sp)
    li a0,1
    mv a1,t0
    mv a2,t1
    li a7,64
    ecall
    lw t0,0(sp)
    beqz t0,2f
    li a0,1
    la a1,newline
    li a2,1
    li a7,64
    ecall
2:
    lw a0,4(sp)
    addi sp,sp,16
    ret
.globl sleep_ms
sleep_ms:
    li a0,0
    li a7,93
    ecall
.section .rodata
newline: .byte 10
`;
async function assemble(source,name){
 const diagnostics=[];const opt={noInitialRun:true,wasmBinary:asWasm,print:s=>diagnostics.push(s),printErr:s=>diagnostics.push(s)};
 const a=await as(opt);a.FS.writeFile(name,source+"\n");
 assert.equal(a.callMain(["-march=rv32imac","-mabi=ilp32","-mno-relax",name,"-o","file.o"]),0,diagnostics.join("\n"));
 return a.FS.readFile("file.o").slice();
}
async function context(id){const html=await read("site/lessons/"+id+"/index.html");return JSON.parse(html.match(/id="lesson-data">([\s\S]*?)<\/script>/)[1]);}
async function execute(id,{draft="explore",edit=s=>s,editProject=p=>p}={}){
 const lesson=await context(id), contract=contracts[id];
 let sources;
 if(contract.project){
   const p=editProject(structuredClone(lesson.projectDrafts[draft]));
   const {filename,source,asmSources}=picoProjectSource(p,contract.outputs,contract.memory);
   sources=[{name:filename,source},...asmSources];
 }else{
   const original=draft==="explore"?lesson.starter:lesson.chapterDrafts[draft].starter;
   sources=[{name:"source.s",source:sharedPicoSource(edit(original),contract.outputs,contract.memory)}];
 }
 sources.push({name:"shim.s",source:shim});
 const diagnostics=[];const linker=await ld({noInitialRun:true,wasmBinary:ldWasm,print:s=>diagnostics.push(s),printErr:s=>diagnostics.push(s)});
 const objectNames=[];
 for(const [i,file] of sources.entries()){
   const name="object-"+i+".o"; objectNames.push(name);
   linker.FS.writeFile(name,await assemble(file.source,file.name));
 }
 assert.equal(linker.callMain(["-melf32lriscv","--no-relax","-Ttext=0x10000","-e","_test_start",...objectNames,"-o","test.elf"]),0,diagnostics.join("\n"));
 const elf=join(temp,"test.elf");await writeFile(elf,linker.FS.readFile("test.elf"),{mode:0o700});
 const report=execFileSync(qemu,[elf],{encoding:"utf8",timeout:5000});
 console.log(id,draft,JSON.stringify(report));
 return Object.fromEntries(report.trim().split("\n").map(line=>line.split(": ")));
}
const bytes=values=>values.flatMap(v=>{const n=BigInt.asUintN(64,BigInt(v));return Array.from({length:8},(_,i)=>Number((n>>BigInt(i*8))&255n));});
const hex=values=>values.map(v=>v.toString(16).padStart(2,"0")).join(" ");
const dwords=values=>hex(bytes(values));
function check(actual,expected){
 for(const [key,value] of Object.entries(expected))assert.equal(actual[key],String(value),key);
}
try{
 check(await execute("carry-overflow"),{t2:"0x00000000",t3:1,t4:0});
 check(await execute("carry-overflow",{edit:s=>s.replace("li t0, -1","li t0, 0x7fffffff")}),{t2:"0x80000000",t3:0,t4:1});
 check(await execute("carry-overflow",{edit:s=>s.replace("li t0, -1","li t0, 3").replace("li t1, 1","li t1, 4")}),{t2:"0x00000007",t3:0,t4:0});
 check(await execute("carry-overflow",{edit:s=>s.replace("li t0, -1","li t0, 0x80000000").replace("li t1, 1","li t1, 0x80000000")}),{t2:"0x00000000",t3:1,t4:1});
 check(await execute("multiply-halves"),{t2:"0xfffffffa",t3:"0xffffffff",t4:"0x00000002",t5:"0xffffffff"});
 check(await execute("multiply-halves",{edit:s=>s.replace("li t1,3","li t1,0x80000000")}),{t2:"0x00000000",t3:"0x00000001",t4:"0x7fffffff",t5:"0xffffffff"});
 check(await execute("divide-and-remainder"),{t2:-2,t3:-1,t4:1431655763,t5:0});
 check(await execute("divide-and-remainder",{edit:s=>s.replace("li t0,-7","li t0,7").replace("li t1,3","li t1,0")}),{t2:-1,t3:7,t4:4294967295,t5:7});
 check(await execute("read-immediate-offsets"),{t1:-8,"low word":"0x55667788","high word":"0x11223344",words:dwords([0x1122334455667788n,0x0102030405060708n,0x1122334455667788n,0x0badc0den])});
 const addresses=await execute("addresses-and-values");check(addresses,{t2:42,t3:-7,first:dwords([42]),second:dwords([-7])});
 assert.equal(BigInt(addresses.t1)-BigInt(addresses.t0),8n);
 check(await execute("load-store-eight-bytes"),{"low word":"0x55667788","high word":"0x11223344",lesson_data:dwords([0x0102030405060708n,0x1122334455667788n,0x1122334455667788n])});
 check(await execute("array-indexing"),{t2:5,t4:21,t5:-3,t6:12,array:dwords([7,-3,12,0,5]),count:dwords([5])});
 check(await execute("array-indexing",{edit:s=>s.replace("7,-3,12,0,5","-1,-2,-3,-4,-5")}),{t2:5,t4:-15,t5:-5,t6:-1});
 check(await execute("pointer-reversal"),{t6:2,guard_left:dwords([0x1234]),array:dwords([5,4,3,2,1]),guard_right:dwords([0x5678])});
 check(await execute("pointer-reversal",{edit:s=>s.replace("count: .dword 5","count: .dword 4")}),{t6:2,array:dwords([4,3,2,1,5])});
 const records=[[1,-7,100],[2,42,210],[3,-1,300]].flatMap(([tag,reading,total])=>[tag,0,0,0,...bytes([reading]).slice(0,4),...bytes([total])]);
 check(await execute("record-layout"),{t3:2,t4:42,t5:210,records:hex(records)});
 check(await execute("array-string-library",{draft:"reference"}),{s1:11,s2:0,s3:2,dst:"41 42 00 aa",guard:"cc"});
 check(await execute("stack-frame"),{t2:24});
 check(await execute("nested-call-repair",{draft:"reference"}),{t2:24});
 check(await execute("stack-arguments-recursion"),{s1:16,s2:120,s3:0});
 check(await execute("stack-arguments-recursion",{edit:s=>s.replace("li a0,5","li a0,0")}),{s1:16,s2:1,s3:0});
 check(await execute("stats-library",{draft:"reference"}),{s1:99,s2:16,s3:7,s4:0,out1:dwords([-3,12,1]),out2:dwords([7,7,1]),guard_left:dwords([0x1234]),guard_right:dwords([0x5678])});
 check(await execute("directives-sections-symbols"),{s1:42,input:dwords([21]),scratch:dwords([42])});
 check(await execute("object-unresolved-symbols",{draft:"triple"}),{s1:15,scratch:dwords([15])});
 check(await execute("pc-relative-relocations"),{s1:37});
 check(await execute("linker-relaxation"),{s1:8});
 check(await execute("linker-relaxation",{editProject:p=>{p.files.find(f=>f.name==="increment.s").source=p.files.find(f=>f.name==="increment.s").source.replace("addi a0,a0,1","addi a0,a0,9");return p;}}),{s1:16});
 check(await execute("elf-headers-segments"),{s1:42,input:dwords([21])});
 console.log("Independent RV32 CPU report cases passed; no physical board or USB operation claimed.");
}finally{await rm(temp,{recursive:true,force:true});}
