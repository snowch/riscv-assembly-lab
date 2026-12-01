// Copyright © 2026 Christopher Snow
// Independent Linux user-mode CPU comparison: actual source bodies, replacing
// only the explicit xv6 exit with disclosed assertions and Linux exit.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp,rm,writeFile,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {src,bytes} from "./chapter5-runtime.js";
import {projectSource as file,objectProject} from "./chapter5-project.js";
import * as C from "./chapter5-cases.js";
const dir=await mkdtemp(join(tmpdir(),"riscv-v-")),path=join(dir,"program.elf");
let qualified=0,abiCases=0;
const packed=a=>a.flatMap(bytes);
const exit=/    (?:addi a0,\s*x0,\s*0|li a0,\s*0)\n    (?:addi a7,\s*x0,\s*2|li a7,\s*2)\n    ecall\n/;
async function check(project,registers={},memory={},stack=false,extra=[]){
 const assertions=[...extra];
 if(stack)assertions.push("    bne sp,s0,chapter5_bad");
 for(const [r,v] of Object.entries(registers))assertions.push(`    li a4,${v}\n    bne ${r},a4,chapter5_bad`);
 for(const [label,data] of Object.entries(memory)){
  assertions.push(`    la a4,${label}`);
  data.forEach((v,i)=>assertions.push(`    lbu a5,${i}(a4)\n    li a6,${v}\n    bne a5,a6,chapter5_bad`));
 }
 const epilogue=[...assertions,"    li a0,0","    j chapter5_exit","chapter5_bad:","    li a0,1","chapter5_exit:","    li a7,93","    ecall",""].join("\n");
 assert.match(project["start.s"],exit);const files={...project,"start.s":project["start.s"].replace(exit,()=>epilogue)};
 const built=await objectProject(files);await writeFile(path,built.elf,{mode:0o755});
 const r=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[path],{encoding:"utf8",timeout:5000});if(r.error)throw r.error;assert.equal(r.signal,null);assert.equal(r.status,0,r.stderr);
 qualified++;
}
const leaf=(s,a,b)=>s.replace("addi a0, x0, 7","addi a0, x0, "+a).replace("addi a1, x0, 5","addi a1, x0, "+b);
const inter=(s,a,b)=>s.replace("li a0,7","li a0,"+a).replace("li a1,5","li a1,"+b);
try{
 let s=await src("leaf-call");for(const [a,b,sum] of C.leaf)await check({"start.s":leaf(s,a,b)},{t2:sum});
 s=await src("argument-return-convention-sentinel");for(const [a,b,sum] of C.sentinel)await check({"start.s":leaf(s,a,b)},{t2:sum,t3:99,s0:99});
 s=await src("nested-call-repair-reference");for(const [i,[a,b,sum]] of [[7,5,24],...C.nested].entries())await check({"start.s":leaf(s,a,b).replace("_start:\n","_start:\n    mv s0,sp\n"+"    nop\n".repeat(i))},{t2:sum},{},true);
 s=await src("stack-arguments-recursion");for(const [a,ninth,n,sum,f] of [[7,9,5,16,120],...C.recursion])await check({"start.s":s.replace("li a0,7","li a0,"+a).replace("li t0,9","li t0,"+ninth).replace("li a0,5","li a0,"+n)},{s1:sum,s2:f,s3:0},{},true);
 for(const [folder,names] of [["interop-c-calls-asm",["start.s","calculate.c","add.s"]],["interop-asm-calls-c",["start.s","add.c"]]]){
  const base=Object.fromEntries(await Promise.all(names.map(async n=>[n,await file(folder,n)])));
  for(const [a,b,result] of [[7,5,24],...C.interop])await check({...base,"start.s":inter(base["start.s"],a,b)},{s1:result});
 }
 // Exact architect-approved three visible project files. No support injection.
 const base={"start.s":await file("aggregate-layout","start.s"),"record.c":await file("aggregate-layout","record.c"),"memset.s":await file("aggregate-layout","memset.s")};
 for(const [tag,reading,total,x,y,score,nx,ny] of [[7,-12,100,3,9,95,4,8],...C.aggregate]){
  const p=base["start.s"].replace(".byte 7",".byte "+tag).replace(".word -12",".word "+reading).replace(".dword 100",".dword "+total).replace("li a0,3","li a0,"+x).replace("li a1,9","li a1,"+y);
  await check({...base,"start.s":p},{s1:score,s2:160408,s3:nx,s4:ny},{record:[tag,0,0,0,...bytes(reading).slice(0,4),...bytes(total)]});
 }
 // Erroneous exercise result is genuinely different from correct starter.
 await check({...base,"record.c":await file("aggregate-layout","record-exercise.c")},{s1:119,s2:160408,s3:4,s4:10});
 const supportCaller=await readFile(new URL("./chapter5-memset-abi-caller.s",import.meta.url),"utf8");
 const sentinels=Object.fromEntries(Array.from({length:12},(_,i)=>["s"+i,90+i]));
 for(const count of [0,1,3]){
  await check({"start.s":supportCaller.replace("li a2,3","li a2,"+count),"memset.s":base["memset.s"]},sentinels,{buffer:[...Array(count).fill(0xa5),...[0x11,0x22,0x33].slice(count)],guard_left:[0xcc],guard_right:[0xcc]},false,["    la a4,buffer","    bne a0,a4,chapter5_bad","    la a4,initial_sp","    ld a4,0(a4)","    bne sp,a4,chapter5_bad"]);
  abiCases++;
 }
 const start=await file("stats-library","start.s"),stats=await file("stats-library","stats-reference.s");
 for(const [a,n1,n2,s1,s2,o1,o2] of [[[7,-3,12,0],4,1,16,7,[-3,12,1],[7,7,1]],...C.stats]){
  const p=start.replace("array: .dword 7,-3,12,0","array: .dword "+a.join(",")).replace("li a1,4\n    la a2,out1","li a1,"+n1+"\n    la a2,out1").replace("li a1,1\n    la a2,out2","li a1,"+n2+"\n    la a2,out2");
  await check({"start.s":p,"stats.s":stats},{s1:99,s2:s1,s3:s2,s4:0},{array:packed(a),out1:packed(o1),out2:packed(o2),guard_left:bytes(0x1234),guard_right:bytes(0x5678)},true);
 }
 console.log("Independent QEMU complete-body comparisons passed",qualified,"total including",abiCases,"explicit support ABI cases.");
}finally{await rm(dir,{recursive:true,force:true});}
