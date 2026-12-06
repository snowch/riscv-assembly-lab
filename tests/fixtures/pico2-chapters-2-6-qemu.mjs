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
.globl stdio_putchar
stdio_putchar:
    addi sp,sp,-16
    sb a0,0(sp)
    li a0,1
    mv a1,sp
    li a2,1
    li a7,64
    ecall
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
async function context(id){const html=await read("site/lessons/"+id+"/index.html");return JSON.parse(html.match(/id="(?:external-)?lesson-data">([\s\S]*?)<\/script>/)[1]);}
async function execute(id,{draft="explore",edit=s=>s,editProject=p=>p}={}){
 const contract=contracts[id], lesson=contract.standalone?{starter:await read("site/lessons/take-program-outside/sum.s")}:await context(id);
 let sources;
 if(contract.project){
   const p=editProject(structuredClone(lesson.projectDrafts[draft]));
   const {filename,source,asmSources}=picoProjectSource(p,contract.outputs,contract.memory);
   sources=[{name:filename,source},...asmSources];
 }else{
   const original=contract.external?lesson.externalDrafts[draft].source:draft==="explore"?lesson.starter:lesson.chapterDrafts[draft].starter;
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
 return Object.assign(Object.fromEntries(report.trim().split("\n").map(line=>line.split(": "))),{raw:report});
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
 // Chapters 7, 10–12 and 14: actual same-source RV32 CPU reports.
 check(await execute("data-hazards-forwarding"),{t1:5,t2:7,t3:12,t4:17});
 check(await execute("data-hazards-forwarding",{edit:s=>s.replace(".dword 7",".dword -7")}),{t2:-7,t3:-2,t4:3});
 check(await execute("sequential-strided-arrays"),{t1:0,t2:10,t3:4,t4:8});
 check(await execute("sequential-strided-arrays",{edit:s=>s.replace("li t4,8","li t4,32")}),{t1:0,t2:28,t3:13,t4:32});
 check(await execute("integrated-performance-comparison"),{t2:-10});
 check(await execute("integrated-performance-comparison",{draft:"reference"}),{t2:10});
 check(await execute("reservation-retry",{draft:"single"}),{t2:0,t3:1,t4:0,t5:1,counter:"01 00 00 00"});
 check(await execute("fence-i-local"),{s0:7,s1:9});
 const stack=await execute("elf-load-stack");check(stack,{s3:0,t2:"0x55667788",t3:"0x11223344",marker:dwords([0x1122334455667788n])});
 check(await execute("ecall-write"),{s0:3,msg:"48 69 0a"});
 assert.equal((await execute("boot-print")).raw,"Hello, UART!\n");
 const storage=await execute("startup-storage");check(storage,{s0:"0x55667788",s1:"0x00000000",s2:0,init_image:dwords([0x1122334455667788n]),run_data:dwords([0x1122334455667788n]),zero_data:dwords([0])});
 check(await execute("startup-storage",{editProject:p=>{p.files[0].source=p.files[0].source.replace("0x1122334455667788","-1");return p;}}),{run_data:dwords([-1]),zero_data:dwords([0])});
 check(await execute("linker-placement"),{marker:dwords([0x123456789abcdef0n]),scratch:dwords([0x123456789abcdef0n])});
 const guards={before:dwords([0x1122334455667788n]),after:dwords([0x7766554433221100n]),out_before:dwords([0x1122334455667788n,-5,7,5,0x7766554433221100n])};
 check(await execute("array-statistics",{draft:"reference"}),{s0:-5,s1:7,s2:5,...guards});
 check(await execute("debug-statistics",{draft:"reference"}),{s0:-5,s1:7,s2:5,...guards});
 const stats=await read("content/chapter-14/separate-caller-abi-starter/stats.s");
 const abi=await execute("separate-caller",{draft:"abi-starter-practice",editProject:p=>{p.files.find(f=>f.name==="stats.s").source=stats;return p;}});check(abi,{s0:"0x00000010",s1:"0x00000011",s2:"0x00000012",...guards});
 assert.equal(abi.sp_before,dwords([BigInt(abi.sp)]));
 check(await execute("decode-trace"),{t1:0,t2:10,t3:5,t4:0});
 check(await execute("decode-trace",{draft:"destination"}),{t1:0,t2:0,t3:5,t4:5});
 check(await execute("decode-trace",{draft:"negative"}),{t1:0,t2:-12,t3:-5});
 // New shared source comparison cases. No physical peripherals/timing observed.
 check(await execute("take-program-outside"),{t2:21});
 check(await execute("word-results"),{"t3 hex":"0x80000000","t3 signed":-2147483648});
 check(await execute("word-results",{edit:s=>s.replace("0x000000007fffffff","0xffffffff")}),{"t3 hex":"0x00000000","t3 signed":0});
 for(const id of ["single-cycle-datapath","multi-cycle-execution"]){
   check(await execute(id),{t3:12,t4:12,t5:1});
   check(await execute(id,{edit:s=>s.replace("addi t2,x0,5","addi t2,x0,4")}),{t3:11,t4:12,t5:0});
 }
 check(await execute("memory-widths-and-endian"),{t1:-128,t2:128,t3:-32767,t4:32769,block:"80 ff 01 80 7f 80 ff 80",scratch:"ef 77 ef cd ef cd ab 89",whole:"ef cd ab 89 67 45 23 01",guard:"cc 33 aa 55 de c0 ad 0b"});
 for(const [offset,remainder,value,loaded] of [[0,0,"0x04030201",1],[4,0,"0x08070605",1],[8,0,"0x0c0b0a09",1],[20,0,"0x18171615",1],[1,1,"0xffffffff",0],[24,0,"0xffffffff",0],[-8,0,"0xffffffff",0]])
  check(await execute("alignment-and-target-behavior",{edit:s=>s.replace("li t1, 8","li t1, "+offset)}),{t3:remainder,t2:value,t6:loaded});
 check(await execute("read-binary32"),{t1:0,t2:127,t3:"0x00400000"});
 check(await execute("read-binary32",{edit:s=>s.replace("0x3fc00000","0x80000001")}),{t1:1,t2:0,t3:"0x00000001"});
 check(await execute("zbb-bit-operations"),{s0:2,s1:0,s2:0,s3:"0xc0000000"});
 check(await execute("zbb-bit-operations",{edit:s=>s.replace("li t0,0x80000001","li t0,0")}),{s0:0,s1:32,s2:32,s3:"0x00000000"});
 check(await execute("scalar-vector-add"),{a3:0,scalar_out:hex(Array.from({length:11},()=>[12,0,0,0]).flat()),guard_scalar:"df 9b 57 13"});
 check(await execute("scalar-vector-add",{edit:s=>s.replaceAll("li a3,11","li a3,0")}),{a3:0,scalar_out:hex(Array(44).fill(0)),guard_scalar:"df 9b 57 13"});
 check(await execute("numerical-calibration",{draft:"fixed"}),{t1:52,t2:52,a1:0,a2:0});
 check(await execute("numerical-calibration",{draft:"fixed",editProject:p=>{p.files[0].source=p.files[0].source.replace("24,32,4","1,8,-1");return p;}}),{t1:0,t2:-1,a1:8,a2:-8});
 check(await execute("port-statistics",{draft:"reference"}),{s0:-5,s1:7,s2:5,...guards});
 check(await execute("port-statistics",{draft:"ref-empty"}),{s0:0,s1:0,s2:0,out_before:dwords([0x1122334455667788n,0,0,0,0x7766554433221100n])});
 // Final scoped comparisons: each uses the selected current source and real RV32 instructions.
 check(await execute("branch-prediction-model"),{"one-bit misses":6,"two-bit misses":5});
 check(await execute("branch-prediction-model",{edit:s=>s.replace("1,1,1,0,1,1,1,0,1,1,1,0","0,0,0,0,0,0,0,0,0,0,0,0")}),{"one-bit misses":0,"two-bit misses":0});
 check(await execute("memory-hierarchy-locality"),{"model misses":2,"model hits":3});
 check(await execute("memory-hierarchy-locality",{edit:s=>s.replace("li t2,4","li t2,3")}),{"model misses":4,"model hits":1});
 check(await execute("cache-mapping-lru"),{"direct misses":7,"two-way misses":5});
 for(const [policy,fills,writes] of [[0,3,1],[1,3,2],[2,2,2]])
   check(await execute("cache-write-policies",{edit:s=>s.replace("li s0,0","li s0,"+policy)}),{"model fills":fills,"model writes":writes});
 for(const [order,y] of [[0,0],[1,1]])
   check(await execute("coherence-consistency",{edit:s=>s.replace("li t0,0","li t0,"+order)}),{"first X":1,"first Y":y,"later X":1,"later Y":1});
 check(await execute("sv39-page-walk"),{VPN2:1,VPN1:9,VPN0:52,"model address":"0x00abc567"});
 check(await execute("sv39-page-walk",{edit:s=>s.replace("0x41234567","0x41234000")}),{"model address":"0x00abc000"});
 for(const [invalidate,result] of [[0,"0x00000abc"],[1,"0x00000def"]])
   check(await execute("tlb-sfence",{edit:s=>s.replace("li t0,0","li t0,"+invalidate)}),{"initial cached page":"0x00000abc","next software result":result,"backing mapping":"0x00000def"});
 check(await execute("vector-length",{draft:"scalar"}),{"software chunk":4,remaining:7});
 check(await execute("vector-length",{draft:"scalar",edit:s=>s.replace("li t0,11","li t0,3")}),{"software chunk":3,remaining:0});
 check(await execute("vector-load-add-store",{draft:"scalar"}),{out:"06 00 00 00 08 00 00 00 0a 00 00 00 0c 00 00 00",guard:"78 56 34 12"});
 check(await execute("vector-mask-strip-mining",{draft:"scalar"}),{values:"00 00 00 00 07 00 00 00 00 00 00 00 00 00 00 00 09 00 00 00",guard:"78 56 34 12"});
 check(await execute("fp-load-store",{draft:"integer"}),{"single raw word":"0x3fc00000","double low":"0x00000000","double high":"0xc0040000",destination:"00 00 c0 3f 00 00 00 00 00 00 04 c0",guard:"78 56 34 12"});
 for(const [numerator,quotient,remainder,rounded] of [[7,3,1,4],[5,2,1,2],[8,4,0,4]])
   check(await execute("fp-arithmetic-rounding",{draft:"integer",edit:s=>s.replace("li t0,7","li t0,"+numerator)}),{quotient,remainder,"rounded integer":rounded});
 check(await execute("hard-float-call",{draft:"integer"}),{"preserved integer":77,"integer result":20});
 check(await execute("timer-context-switch"),{"restored first":17,"restored second":29,"other first":99,"other second":101});
 check(await execute("guard-page-fault"),{"last element value":5});
 check(await execute("performance-explanation"),{t1:0,t2:10,t3:5,t4:0});
 console.log("Independent RV32 CPU report cases passed; no physical board or USB operation claimed.");
}finally{await rm(temp,{recursive:true,force:true});}
