// Copyright © 2026 Christopher Snow
// Independent functional arithmetic comparison only. Explicit Linux epilogue
// replaces only xv6 exit; neither engine yields measured pipeline/cache timing.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {build} from "../../tools/course-runner.js";
import {src} from "./chapter7-runtime.js";
const d=await mkdtemp(join(tmpdir(),"chapter7-")),path=join(d,"program.elf");let count=0;
async function check(s,regs){
 const checks=Object.entries(regs).map(([r,n])=>`    li a4,${n}\n    bne ${r},a4,chapter7_bad`);
 const epilogue=[...checks,"    li a0,0","    j chapter7_exit","chapter7_bad:","    li a0,1","chapter7_exit:","    li a7,93","    ecall",""].join("\n");
 const exit=/    li a0,0\n    li a7,2\n    ecall\n/;assert.match(s,exit);
 const p=s.replace(exit,()=>epilogue),b=await build(p,{kind:"program",language:"asm"},{},"linux");assert.equal(b.program,p);
 await writeFile(path,b.elf,{mode:0o755});const r=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[path],{encoding:"utf8",timeout:5000});if(r.error)throw r.error;assert.equal(r.signal,null);assert.equal(r.status,0,r.stderr);count++;
}
try{
 let s=await src("clock-latency-throughput");for(const [i,n] of [[1,13],[-2,10]])await check(s.replace("addi t2,t2,1","addi t2,t2,"+i),{t2:n});
 s=await src("five-stage-pipeline");await check(s,{t0:3,t1:4,t2:5,t3:6});
 s=await src("data-hazards-forwarding");for(const [v,i,a,b,c] of [[7,5,7,12,17],[0,9,0,9,18],[-4,2,-4,-2,0],[13,13,13,26,39]])await check(s.replace("value: .dword 7","value: .dword "+v).replace("li t1,5","li t1,"+i),{t2:a,t3:b,t4:c});
 s=await src("control-hazards-flush");for(const n of [1,2,3,4,5,6])await check(s.replace("li t0,3","li t0,"+n),{t0:0,t1:n});
 s=await src("sequential-strided-arrays");for(const [stride,sum] of [[8,10],[16,16],[32,28]])await check(s.replace("li t4,8","li t4,"+stride),{t1:0,t2:sum});
 s=await src("superscalar-renaming-ooo");for(const [a,b,c,d,result] of [[3,4,5,6,[12,11,15,15]],[0,9,-4,2,[0,-2,0,7]],[-2,7,8,-1,[-14,7,-16,14]]])await check(s.replace("li t0,3","li t0,"+a).replace("li t1,4","li t1,"+b).replace("li t2,5","li t2,"+c).replace("li t3,6","li t3,"+d),Object.fromEntries(["t4","t5","t6","a1"].map((n,i)=>[n,result[i]])));
 const fault=await src("integrated-performance-comparison");await check(fault,{t2:-10});
 s=await src("integrated-performance-comparison-reference");for(const [stride,sum,first] of [[8,10,null],[16,16,null],[32,28,null],[8,8,[-1,3,-2,8]],[8,0,[0,0,0,0]]]){
  let p=s.replace("li t4,8","li t4,"+stride);if(first)p=p.replace("array: .dword 1,2,3,4,","array: .dword "+first.join(",")+",");await check(p,{t2:sum});
 }
 console.log(count,"independent QEMU functional body cases passed; no hardware timing claim.");
}finally{await rm(d,{recursive:true,force:true});}
