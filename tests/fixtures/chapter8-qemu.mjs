// Copyright © 2026 Christopher Snow
// Independent actual QEMU functional comparison, not pinned browser qualification.
// Exact visible instruction bodies; Linux assertions/exit replace only xv6 exit.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {build} from "../../tools/course-runner.js";
import {src,bytes} from "./chapter8-runtime.js";
import {readElf} from "../../site/course/elf.js";
const dir=await mkdtemp(join(tmpdir(),"chapter8-qemu-")),path=join(dir,"program.elf");let count=0;
const box=x=>"0xffffffff"+x,sign=x=>BigInt.asIntN(32,BigInt("0x"+x));
async function check(label,s,regs={},memory={},extra=[]){
 const assertions=[...extra];
 for(const [r,v] of Object.entries(regs))assertions.push(`    li a4,${v}\n    bne ${r},a4,chapter8_bad`);
 for(const [name,values] of Object.entries(memory)){assertions.push(`    la a4,${name}`);values.forEach((v,i)=>assertions.push(`    lbu a5,${i}(a4)\n    li a6,${v}\n    bne a5,a6,chapter8_bad`));}
 const epilogue=[...assertions,"    li a0,0","    j chapter8_exit","chapter8_bad:","    li a0,1","chapter8_exit:","    li a7,93","    ecall",""].join("\n"),exit=/    li a0,0\n    li a7,2\n    ecall\n/;
 assert.match(s,exit);const p=s.replace(exit,()=>epilogue),b=await build(p,{kind:"program",language:"asm"},{},"linux");assert.equal(b.program,p);
 assert.equal(readElf(b.elf).view.getUint32(48,true)&6,4,"actual ELF double-float ABI flag");
 await writeFile(path,b.elf,{mode:0o755});const r=spawnSync(process.env.RISCV_QEMU??"qemu-riscv64",[path],{encoding:"utf8",timeout:5000});if(r.error)throw r.error;assert.equal(r.signal,null,label);assert.equal(r.status,0,label+" "+r.stderr);count++;
}
try{
 let s=await src("fp-load-store");
 for(const [a,b] of [["3fc00000","c004000000000000"],["80000000","0000000000000001"],["7fc00000","7ff0000000000000"],["00000001","8000000000000000"],["bf000000","3ff8000000000000"]]){
  const p=s.replace("0x3fc00000","0x"+a).replace("0xc004000000000000","0x"+b);
  await check("8.3",p,{t1:box(a),t2:"0x"+b},{dst_s:bytes("0x"+a).slice(0,4),dst_d:bytes("0x"+b),guard:bytes("0x11223344").slice(0,4),guard2:bytes("0x55667788").slice(0,4)});
 }
 await check("8.3 faulty store",await src("fp-load-store-exercise"),{t1:box("3fc00000")},{dst_s:[0,0,0,0],guard2:bytes("0x3fc00000").slice(0,4)});
 await check("8.4 S rounding",await src("fp-arithmetic-rounding"),{s0:1,s1:0x3f800000,s2:1,s3:0x3f800001,s4:1,s5:1,s6:1});
 await check("8.4 D rounding",await src("fp-arithmetic-rounding-double"),{s0:1,s1:"0x3ff0000000000000",s2:1,s3:"0x3ff0000000000001",s4:1,s5:1,s6:1});
 await check("8.4 negative S",await src("fp-arithmetic-rounding-negative"),{s0:1,s1:sign("bf800001"),s2:1,s3:sign("bf800000"),s4:1,s5:-1,s6:1});
 for(const [mode,rows] of [["s",[["3f800000","40400000","3eaaaaab",1],["3f800000","00000000","7f800000",8],["3f800000","80000000","ff800000",8],["00000000","00000000","7fc00000",16]]],["d",[["3ff0000000000000","4008000000000000","3fd5555555555555",1],["3ff0000000000000","0000000000000000","7ff0000000000000",8],["3ff0000000000000","8000000000000000","fff0000000000000",8],["0000000000000000","0000000000000000","7ff8000000000000",16]]]]){
  const ref=await src("fp-division-"+mode),a0=mode==="s"?"3f800000":"3ff0000000000000",b0=mode==="s"?"40400000":"4008000000000000";
  for(const [a,b,result,flags] of rows)await check("8.4 "+mode+" division",ref.replace("0x"+a0,"0x"+a).replace("0x"+b0,"0x"+b),{s0:flags,s1:mode==="s"?sign(result):"0x"+result});
 }
 await check("8.4 fused S",await src("fp-fused-comparison"),{s0:1,s1:0,s2:0,s3:sign("a8800000")});
 s=await src("fp-conversion-double");for(const [x,a,b] of [["4004000000000000",2,3],["c004000000000000",-2,-3]])await check("8.4 conversion",s.replace("0x4004000000000000","0x"+x),{s0:1,s1:a,s2:1,s3:b});
 await check("8.4 compare/class",await src("fp-compare-class-double"),{s0:1,s1:0,s2:0,s3:0,s4:0,s5:16,s6:8,s7:32,s8:512});
 await check("8.4 sticky flags",await src("fp-sticky-flags"),{s0:8,s1:9,s2:0});
 s=await src("hard-float-call");
 for(const [a,b,result] of [["3ff8000000000000","4000000000000000","4014000000000000"],["4000000000000000","4008000000000000","4022000000000000"],["c000000000000000","3fe0000000000000","bfe0000000000000"],["0000000000000000","4010000000000000","4010000000000000"]]){
  // Explicit test-only caller captures initial sp; visible source body unchanged.
  const p=s.replace("li t0,0x3ff8000000000000\n    fmv.d.x fa0","li t0,0x"+a+"\n    fmv.d.x fa0").replace("li t0,0x4000000000000000\n    fmv.d.x fa1","li t0,0x"+b+"\n    fmv.d.x fa1").replace("_start:\n","_start:\n    mv s7,sp\n");
  await check("8.5 assembly caller",p,{t1:"0x"+result,t2:"0x401c000000000000"},{},["    bne sp,s7,chapter8_bad"]);
 }
 await check("8.5 omitted restore",await src("hard-float-call-exercise"),{t1:"0x4014000000000000",t2:"0x4008000000000000"});
 s=await src("numerical-calibration-reference");
 const rows=[["4000000000000000","4008000000000000","3ff0000000000000","401c000000000000",0],["3fe0000000000000","4020000000000000","bff0000000000000","4008000000000000",0],["c000000000000000","4008000000000000","3ff0000000000000","c014000000000000",0],["0000000000000000","4010000000000000","bff0000000000000","bff0000000000000",0],["7ff0000000000000","0000000000000000","3ff0000000000000","7ff8000000000000",16],["7ff8000000000000","4000000000000000","3ff0000000000000","7ff8000000000000",0],["3ff0000000000001","3feffffffffffffe","bff0000000000000","b970000000000000",0]];
 for(const [m,x,b,result,flags] of rows){const p=s.replace(/params: .dword .*/,["params: .dword","0x"+m+",0x"+x+",0x"+b].join(" "));await check("8.6",p,{t1:flags,t2:"0x"+result});}
 const sep=(await src("numerical-calibration-separate")).replace(/params: .dword .*/,"params: .dword 0x3ff0000000000001,0x3feffffffffffffe,0xbff0000000000000");
 await check("8.6 separate",sep,{t1:1,t2:0});await check("8.6 TODO",await src("numerical-calibration"),{t1:0,t2:0});
 console.log(count,"independent QEMU exact-body FP cases passed; NOT pinned browser/runtime/FPR/context qualification.");
}finally{await rm(dir,{recursive:true,force:true});}
