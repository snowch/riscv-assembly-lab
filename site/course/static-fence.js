// Copyright © 2026 Christopher Snow
// #103 ordinary static one-hart teaching scope. No code-memory stores,
// mutation, protection experiments, or runtime instruction-byte reads.
const normal=s=>s.split("\n").map(l=>l.split("#")[0].replace(/\s+/g,"")).filter(Boolean).join("\n");
const approved=(immediate,dual=false)=>normal(`.option norvc
.option norelax
${dual?".ifdef LAB_PICO2\n.option arch,+zifencei\n.endif\n":""}.text
.globl _start
_start:
 jal ra,first
 mv s0,a0
 fence.i
 jal ra,second
 mv s1,a0
inspect_result:
${dual?".ifndef LAB_PICO2\n":""} j inspect_result
${dual?".else\n li a0,0\n li a7,2\n ecall\n.endif\n":""}first:
 addi a0,x0,7
 ret
second:
 addi a0,x0,${immediate}
 ret`);
const approvedLinker=normal(`ENTRY(_start)
SECTIONS {
 . = 0x80000000;
 .text : { *(.text*) }
 . = ALIGN(8);
 .data : { *(.data*) }
 .bss : { *(.bss*) *(COMMON) }
}`);
export function staticFenceProject(project){
 return project?.entry==="lesson.s"&&project.files.length===2&&project.buildOptions?.target==="bare-metal"&&project.buildOptions?.hartCount===1&&
 project.buildOptions.linkerScript==="lab.ld"&&[9,5,-1].some(v=>normal(project.files.find(f=>f.name==="lesson.s")?.source??"")===approved(v)||normal(project.files.find(f=>f.name==="lesson.s")?.source??"")===approved(v,true))&&
 normal(project.files.find(f=>f.name==="lab.ld")?.source??"")===approvedLinker;
}
export function linkedStaticFence(project,elf,linked){
 if(!staticFenceProject(project))return null;
 const match=name=>{const s=[...elf.tables.values()].flat().filter(s=>s.name===name);return s.length===1?s[0]:null;};
 const start=match("_start"),result=match("inspect_result"),first=match("first"),second=match("second");
 if(!start||!result||!first||!second||elf.entry!==start.value)return null;
 const word=address=>{try{return elf.view.getUint32(elf.offset(address),true);}catch{return null;}};
 // Inspect the linked ELF read-only, not live instruction memory.
 const fence=start.value+8;
 if(word(fence)!==0x0000100f||word(result.value)!==0x0000006f||new Set([start.value,fence,result.value,first.value,second.value]).size!==5)return null;
 const row=address=>{const r=linked.allInstructions.find(i=>i.address===address);return r?{address:r.address,text:r.text,bytes:r.bytes}:null;};
 const rows={first:row(first.value),fence:row(fence),second:row(second.value)};
 if(Object.values(rows).some(x=>!x))return null;
 return {result:result.value,fence,first:first.value,second:second.value,rows};
}
