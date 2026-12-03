// Copyright © 2026 Christopher Snow
// Explicit external Linux sources, actual QEMU functional results, not browser V support.
import assert from "node:assert/strict";import {spawnSync} from "node:child_process";import {mkdtemp,rm,writeFile} from "node:fs/promises";import {tmpdir} from "node:os";import {join} from "node:path";import {build} from "../../tools/course-runner.js";import {src} from "./chapter9-runtime.js";
const dir=await mkdtemp(join(tmpdir(),"chapter9-")),path=join(dir,"program.elf");let count=0;
const words=xs=>xs.flatMap(x=>{const n=BigInt.asUintN(32,BigInt(x));return Array.from({length:4},(_,i)=>Number(n>>BigInt(8*i)&255n));});
const qemu=process.env.RISCV_QEMU??"qemu-riscv64";
async function check(label,s,regs={},memory={},cpu="rv64,zbb=true",extra=[]){
 const code=[...extra];for(const [r,v] of Object.entries(regs))code.push(`    li a4,${v}\n    bne ${r},a4,chapter9_bad`);
 for(const [name,values] of Object.entries(memory)){code.push(`    la a4,${name}`);values.forEach((v,i)=>code.push(`    lbu a5,${i}(a4)\n    li a6,${v}\n    bne a5,a6,chapter9_bad`));}
 const result=[...code,"    li a0,0","    j chapter9_exit","chapter9_bad:","    li a0,1","chapter9_exit:","    li a7,93","    ecall",""].join("\n");
 const exit=/    li a0,0\n    li a7,(?:93|2)\n    ecall\n/;assert.match(s,exit);const p=s.replace(exit,()=>result),b=await build(p,{kind:"program",language:"asm"},{},"linux");assert.equal(b.program,p);
 await writeFile(path,b.elf,{mode:0o755});const r=spawnSync(qemu,["-cpu",cpu,path],{encoding:"utf8",timeout:5000});if(r.error)throw r.error;assert.equal(r.signal,null,label);assert.equal(r.status,0,label+" "+r.stderr);count++;
}
const array=(s,name,vals)=>s.replace(new RegExp("^"+name+": \\.word .*$","m"),name+": .word "+vals.join(","));
const four=(a,b)=>a.map((x,i)=>BigInt.asIntN(32,BigInt(x)+BigInt(b[i])));
try{
 let s=await src("compressed-mixed-width");for(const [a,b,c] of [[7,5,-2],[3,4,-1],[-5,7,2],[31,-16,-32]])await check("9.1",s.replace("c.li t0,7","c.li t0,"+a).replace("addi t0,t0,5","addi t0,t0,"+b).replace("c.addi t0,-2","c.addi t0,"+c),{t0:a+b+c});
 await check("9.1 repaired",await src("compressed-mixed-width-repair"),{t0:35});
 s=await src("zbb-bit-operations-linux");const scalar=await src("zbb-bit-operations-scalar-linux");
 for(const [value,rot,pop,clz,ctz,raw] of [["0x8000000000000001",1,2,0,0,"0xc000000000000000"],["0",1,0,64,64,"0"],["0x10",4,1,59,4,"1"],["0xffffffffffffffff",17,64,0,0,"0xffffffffffffffff"],["0x8000000000000000",63,1,0,63,"1"],["1",64,1,63,0,"1"]]){
  await check("9.2 Zbb",s.replace("0x8000000000000001",value).replace("li t1,1","li t1,"+rot),{s0:pop,s1:clz,s2:ctz,s3:raw});
  await check("9.2 scalar",scalar.replace("0x8000000000000001",value),{s0:pop,s2:ctz});
 }
 for(const vlen of [128,256]){
  const cpu=`rv64,v=true,vlen=${vlen},elen=64,vext_spec=v1.0`,vlmax=vlen/32;
  s=await src("vector-length-linux");
  for(const [n,m] of [[11,1],[1,1],[3,1],[16,1],[0,1],[11,2],[0,2]]){
   const max=vlmax*m,low=n<=max?n:n>=2*max?max:Math.ceil(n/2),high=n<=max?n:max;
   const p=s.replace("li t0,11","li t0,"+n).replace("e32,m1","e32,m"+m);
   await check("9.3 vl bounds",p,{t2:vlen/8,t4:m===1?0xd0:0xd1},{},cpu,["    bne t1,t3,chapter9_bad",`    li a4,${low}`,"    bltu t1,a4,chapter9_bad",`    li a4,${high}`,"    bgtu t1,a4,chapter9_bad"]);
  }
  s=await src("vector-load-add-store-linux");
  for(const [a,b] of [[ [1,-2,3,2147483647],[10,20,-30,1] ],[[0,1,-1,-2147483648],[0,-1,1,-1]],[[5,6,7,8],[1,2,3,4]]]){
   await check("9.4",array(array(s,"a",a),"b",b),{t1:4},{a:words(a),b:words(b),out:words(four(a,b)),guard:words([0x13579bdf])},cpu);
  }
  const fault=await src("vector-load-add-store-exercise-linux");await check("9.4 actual incorrect subtraction",fault,{t1:4},{out:words([-9,-22,33,2147483646]),guard:words([0x13579bdf])},cpu);
  s=await src("vector-mask-strip-mining-linux");const base=[-3,0,2,-1,5,-8,7,0,-2,9,-10];
  for(const n of [0,1,5,11,17]){
   const values=n===17?Array.from({length:17},(_,i)=>-i-1):base,p=array(s,"values",values).replace("li a1,11","li a1,"+n);
   const output=values.map((x,i)=>i<n&&x<0?x+10:x);
   await check("9.5",p,{a1:0},{values:words(output),guard:words([0x13579bdf])},cpu,["    la a4,values",`    addi a4,a4,${n*4}`,"    bne a0,a4,chapter9_bad"]);
  }
  s=await src("scalar-vector-add-reference-linux");const a=Array.from({length:11},(_,i)=>i+1),b=Array.from({length:11},(_,i)=>11-i);
  for(const [n,x,y] of [[0,a,b],[1,a,b],[5,a,b],[11,a,b],[17,Array.from({length:17},(_,i)=>i),Array.from({length:17},(_,i)=>-2*i)],[2,[2147483647,-1,...a.slice(2)],[1,1,...b.slice(2)]],[3,[2147483647,-1,-3,...a.slice(3)],[1,1,-5,...b.slice(3)]]]){
   const p=array(array(s,"a",x),"b",y).replaceAll("li a3,11","li a3,"+n).replace("scalar_out: .zero 44","scalar_out: .zero "+x.length*4).replace("vector_out: .zero 44","vector_out: .zero "+x.length*4),out=four(x,y).map((v,i)=>i<n?v:0);
   await check("9.6",p,{a3:0},{a:words(x),b:words(y),scalar_out:words(out),vector_out:words(out),guard_scalar:words([0x13579bdf]),guard_vector:words([0x2468ace0])},cpu);
  }
  const bad=await src("scalar-vector-add-linux");await check("9.6 faulty",bad,{a3:0},{scalar_out:words(Array(11).fill(12)),vector_out:words(a.map((v,i)=>v-b[i])),guard_scalar:words([0x13579bdf]),guard_vector:words([0x2468ace0])},cpu);
 }
 console.log(count,"actual independent Linux QEMU scalar/extension cases; VLEN128/256 ELEN64; no browser V/Zbb or OS context claim.");
}finally{await rm(dir,{recursive:true,force:true});}
