// Copyright © 2026 Christopher Snow
// Independent CPU: replace only the disclosed xv6 exit sequence with Linux
// assertions/exit. Learner-facing sources are not changed or wrapped.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {build} from "../../tools/course-runner.js";
import {src,bytes} from "./chapter4-runtime.js";
import * as C from "./chapter4-cases.js";
const output=await mkdtemp(join(tmpdir(),"riscv-chapter4-"));
const file=join(output,"program.elf");let count=0;
const decl=(s,label,d,data)=>s.replace(new RegExp("^"+label+": "+d+" .*$","m"),label+": "+d+" "+data.join(","));
const flat=a=>a.flatMap(bytes);
async function check(s,registers={},memory={},addresses={},name=""){
 const assertions=[];
 for(const [r,v] of Object.entries(registers))assertions.push(`    li a4,${v}\n    bne ${r},a4,chapter4_bad`);
 for(const [r,[label,offset]] of Object.entries(addresses))assertions.push(`    la a4,${label}\n    addi a4,a4,${offset}\n    bne ${r},a4,chapter4_bad`);
 for(const [label,expected] of Object.entries(memory)){
  assertions.push(`    la a4,${label}`);
  expected.forEach((value,i)=>assertions.push(`    lbu a5,${i}(a4)\n    li a6,${value}\n    bne a5,a6,chapter4_bad`));
 }
 const epilogue=[...assertions,"    li a0,0","    j chapter4_exit","chapter4_bad:","    li a0,1","chapter4_exit:","    li a7,93","    ecall",""].join("\n");
 const exit=/    (?:addi a0,\s*x0,\s*0|li a0,\s*0)\n    (?:addi a7,\s*x0,\s*2|li a7,\s*2)\n    ecall\n/;
 assert.match(s,exit);const p=s.replace(exit,()=>epilogue);
 const b=await build(p,{kind:"program",language:"asm"},{},"linux");assert.equal(b.program,p);
 await writeFile(file,b.elf,{mode:0o755});
 const r=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[file],{encoding:"utf8",timeout:5000});
 if(r.error)throw r.error;assert.equal(r.signal,null,name);assert.equal(r.status,0,name+" "+r.stderr);count++;
}
try{
 let s=await src("addresses-and-values");
 for(const [a,b] of [[42,-7],[99,-7],[42,42],[0,0],[-1,1],[17,-32],["9223372036854775807","-9223372036854775808"]])await check(s.replace(".dword 42",".dword "+a).replace(".dword -7",".dword "+b),{t2:a,t3:b,t4:8},{},{t0:["first",0],t1:["second",0]},"4.1");
 s=await src("load-store-eight-bytes");for(const d of ["0x1122334455667788","0xff","0x8000000000000001","0"]){
  for(const [base,ld,sd,ofs] of [[0,8,16,8],[8,0,8,8],[16,-8,0,8],[0,0,16,0]]){
   const p=s.replace("0x1122334455667788",d).replace("    ld t1, 8(t0)\n    sd t1, 16(t0)",(base?`    addi t0, t0, ${base}\n`:"")+`    ld t1, ${ld}(t0)\n    sd t1, ${sd}(t0)`);
   const v=ofs?d:"0x0102030405060708";await check(p,{t1:v},{lesson_data:flat(["0x0102030405060708",d,v])},{t0:["lesson_data",base]},"4.2");
  }
 }
 s=await src("memory-widths-and-endian");for(const [d,p,l,scratch] of C.widths)await check(s.replace("0x80ff807f8001ff80",d).replace("0x0123456789abcdef",p),{...Object.fromEntries(l.map((x,i)=>["t"+(i+1),x])),s1:d,s2:scratch,s3:p,s4:"0x0badc0de55aa33cc"}, {block:flat([d,scratch,p,"0x0badc0de55aa33cc"])},{},"4.3");
 s=await src("alignment-and-target-behavior");const data=Array.from({length:24},(_,i)=>i+1);
 // QEMU Linux user mode is a separate target. Explicitly qualify its outcomes.
 for(const n of [0,8,16,1,4,7]){const v=data.slice(n,n+8).reduce((a,x,i)=>a|(BigInt(x)<<BigInt(i*8)),0n);await check(s.replace("li t1, 8","li t1, "+n),{t2:v,t3:n%8},{bytes:data},{t4:["bytes",n]},"4.4 QEMU LD offset "+n);console.log("QEMU offset",n,"completed with correct bytes");}
 s=await src("alignment-and-target-behavior-exercise");for(const n of [0,8,16,4,12,1,-8,24]){let valid=[0,8,16].includes(n),v=valid?data.slice(n,n+8).reduce((a,x,i)=>a|(BigInt(x)<<BigInt(i*8)),0n):-1;await check(s.replace("li t1, 4","li t1, "+n).replace("andi t6, t4, 3","andi t6, t4, 7"),{t3:valid?1:0,t2:v},{bytes:data},{},"4.4 repaired");}
 s=await src("array-indexing");for(const [a,n,sum,min,max] of [[[7,-3,12,0,5],5,21,-3,12],[[7,-3,-12,0,5],5,-3,-12,7],...C.arrays])await check(decl(decl(s,"array",".dword",a),"count",".dword",[n]),{t2:n,t4:sum,t5:min,t6:max},{array:flat(a)},{},"4.5");
 s=await src("pointer-reversal");for(const [a,n,expected,swaps] of [[[1,2,3,4,5],5,[5,4,3,2,1],2],...C.reversals])await check(decl(decl(s,"array",".dword",a),"count",".dword",[n]),{t6:swaps},{array:flat(expected),guard_left:bytes(0x1234),guard_right:bytes(0x5678)},{},"4.6");
 s=await src("bounded-strings");for(const [a,sc,dc,len,status,dest] of [[[72,105,0,81,82,83,84,85],8,8,2,0,[72,105,0,170,170,170,170,170]],...C.strings])await check(decl(s,"source",".byte",a).replace("li t2,8","li t2,"+sc).replace("li t3,8","li t3,"+dc),{t4:len,t6:status},{source:a,dest,guard:[204]},{},"4.7");
 s=await src("record-layout");for(const [i,tag,reading,total,next] of [[1,2,42,200,210],...C.records]){const data=[[1,-7,100],[2,42,200],[3,-1,300]];data[i]=[tag,reading,total];
  const p=s.replace(/    \.byte 1[\s\S]*?    \.dword 300/,data.map(([t,r,v])=>`    .byte ${t}\n    .zero 3\n    .word ${r}\n    .dword ${v}`).join("\n")).replace("li t1,1","li t1,"+i);data[i][2]=next;
  await check(p,{t3:tag,t4:reading,t5:next},{records:data.flatMap(([t,r,v])=>[t,0,0,0,...bytes(r).slice(0,4),...bytes(v)])},{t2:["records",i*16]},"4.8");}
 s=await src("array-string-library-reference");for(const [a,n,b,sc,dc,sum,status,len,dst] of [[[4,-1,8,0],3,[65,66,0,90],4,4,11,0,2,[65,66,0,170]],...C.libraries])await check(decl(decl(s,"array",".dword",a),"src",".byte",b).replace("li a1,3","li a1,"+n).replace("li a2,4","li a2,"+sc).replace("li a3,4","li a3,"+dc),{s1:sum,s2:status,s3:len},{array:flat(a),src:b,dst,guard:[204]},{},"4.9");
 console.log(count,"independent QEMU complete-body cases passed.");
}finally{await rm(output,{recursive:true,force:true});}
