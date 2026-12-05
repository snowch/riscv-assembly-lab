// Copyright © 2026 Christopher Snow
// 12.5 technical-only ordinary positive timer polling scope. These exact
// comparison strings validate the visible submitted files; never substitute
// source, linker, or runtime bytes. Only newline normalization is permitted.
const canonicalDual=".option norvc\n.equ DELTA,10000\n.text\n.globl _start\n_start:\n.ifdef LAB_PICO2\n    # Poll elapsed microseconds, not a hardware interrupt.\n    li s3,DELTA\n    li t0,1000000\n    bgtu s3,t0,invalid_delta\n    call time_us_64\n    mv s0,a0\nwait_tick:\n    call time_us_64\n    sub s2,a0,s0\n    bltu s2,s3,wait_tick\n    li s1,0\n    j inspect_result\ninvalid_delta:\n    li s1,1\n    li s2,0\ninspect_result:\n    li a0,0\n    li a7,2\n    ecall\n.else\n    li t0,0x0200bff8\n    li t1,0x02004000\n    ld s0,0(t0)\n    li t2,DELTA\n    add s1,s0,t2\n    sd s1,0(t1)\nwait_tick:\n    ld s2,0(t0)\n    bltu s2,s1,wait_tick\ninspect_result:\n    li t2,-1\n    sd t2,0(t1)\npark:\n    wfi\n    j park\n.endif\n";
const canonicalSource=".option norvc\n.equ DELTA,10000\n.text\n.globl _start\n_start:\n    li t0,0x0200bff8\n    li t1,0x02004000\n    ld s0,0(t0)\n    li t2,DELTA\n    add s1,s0,t2\n    sd s1,0(t1)\nwait_tick:\n    ld s2,0(t0)\n    bltu s2,s1,wait_tick\ninspect_result:\n    li t2,-1\n    sd t2,0(t1)\npark:\n    wfi\n    j park\n";
const canonicalLinker="ENTRY(_start)\nMEMORY { RAM (rwx) : ORIGIN = 0x80000000, LENGTH = 128M }\nSECTIONS {\n  .text : { *(.text*) } > RAM\n  .rodata : { *(.rodata*) } > RAM\n  .data : { *(.data*) } > RAM\n  . = ALIGN(8);\n  .bss (NOLOAD) : { *(.bss*) *(COMMON) } > RAM\n  .stack (NOLOAD) : { . = ALIGN(16); stack_bottom = .; . += 4096; stack_top = .; } > RAM\n}\n";
const canonicalTrap=".option norvc\n.equ DELTA,10000\n.text\n.globl _start\n_start:\n    la sp,stack_top\n    li s0,0\n    csrci mstatus,8\n    csrw mie,zero\n    la t0,handler\n    csrw mtvec,t0\n    li t0,0x0200bff8\n    ld t1,0(t0)\n    li t2,DELTA\n    add t1,t1,t2\n    li t0,0x02004000\n    sd t1,0(t0)\n    li t0,0x80\n    csrs mie,t0\n    li t0,0x1234\n    li t1,0x5678\n    li t2,8\n    csrs mstatus,t2\nwait_irq:\n    beqz s0,wait_irq\ninspect_result:\n    j park\n.balign 4\nhandler:\n    addi sp,sp,-32\n    sd t0,0(sp)\n    sd t1,8(sp)\n    sd t2,16(sp)\n    sd t3,24(sp)\n    csrr s1,mcause\n    csrr s2,mepc\n    li t3,0x02004000\n    li t2,-1\n    sd t2,0(t3)\n    li s0,1\n    ld t0,0(sp)\n    ld t1,8(sp)\n    ld t2,16(sp)\n    ld t3,24(sp)\n    addi sp,sp,32\n    mret\npark:\n    wfi\n    j park\n";
const canonicalCounter=".option norvc\n.equ DELTA,10000\n.equ COUNT,3\n.text\n.globl _start\n_start:\n    la sp,stack_top\n    csrci mstatus,8\n    csrw mie,zero\n    li s0,0\n    li s1,0\n    li s2,COUNT\n    la t0,handler\n    csrw mtvec,t0\n    beqz s2,inspect_result\n    li t0,0x0200bff8\n    ld t1,0(t0)\n    li t2,DELTA\n    add t1,t1,t2\n    li t0,0x02004000\n    sd t1,0(t0)\n    li t0,0x80\n    csrs mie,t0\n    csrsi mstatus,8\nmain:\n    beq s1,s2,inspect_result\n    beq s1,s0,main\n    addi s1,s1,1\n    addi a0,s1,48\n    jal ra,putc\n    li a0,10\n    jal ra,putc\n    j main\ninspect_result:\n    csrci mstatus,8\n    j park\n.balign 4\nhandler:\n    addi sp,sp,-32\n    sd t0,0(sp)\n    sd t1,8(sp)\n    sd t2,16(sp)\n    sd t3,24(sp)\n    addi s0,s0,1\n    li t3,0x02004000\n    bgeu s0,s2,disarm\n    li t0,0x0200bff8\n    ld t1,0(t0)\n    li t2,DELTA\n    add t1,t1,t2\n    j set_compare\ndisarm:\n    li t1,-1\nset_compare:\n    sd t1,0(t3)\n    ld t0,0(sp)\n    ld t1,8(sp)\n    ld t2,16(sp)\n    ld t3,24(sp)\n    addi sp,sp,32\n    mret\nputc:\n    li t0,0x10000000\npoll_tx:\n    lbu t1,5(t0)\n    andi t1,t1,0x20\n    beqz t1,poll_tx\n    sb a0,0(t0)\n    ret\npark:\n    wfi\n    j park\n";
const normalized=s=>typeof s==="string"?s.replace(/\r\n/g,"\n").trimEnd():null;
const deltas=[0,100,10000,100000];
function scopedFiles(project){
 if(project?.entry!=="lesson.s"||project.files?.length!==2||project.buildOptions?.target!=="bare-metal"||
    project.buildOptions.hartCount!==1||project.buildOptions.march!=="rv64ima_zicsr_zifencei"||
    project.buildOptions.mabi!=="lp64"||project.buildOptions.linkerScript!=="lab.ld"||
    project.buildOptions.assemblerRelax!==false||project.buildOptions.linkerRelax!==false)return null;
 const source=normalized(project.files.find(f=>f.name==="lesson.s")?.source);
 const linker=normalized(project.files.find(f=>f.name==="lab.ld")?.source);
 if(linker!==normalized(canonicalLinker))return null;
 return {source};
}
export function typedTimerScope(project){
 const files=scopedFiles(project);if(!files)return null;
 const delta=deltas.find(d=>[canonicalSource,canonicalDual].some(source=>files.source===normalized(source.replace("DELTA,10000","DELTA,"+d))));
 return delta===undefined?null:{delta};
}
// Bind only the actual unique linked result and park instructions of the
// exact two-file fixture. The ordinary visible disarm is between them.
export function linkedTimerScope(project,elf,linked){
 const scope=typedTimerScope(project);
 if(!scope)return null;
 const symbols=[...elf.tables.values()].flat();
 const one=name=>{const found=symbols.filter(s=>s.name===name);return found.length===1?found[0].value:null;};
 const result=one("inspect_result"),park=one("park");
 if(!Number.isSafeInteger(result)||!Number.isSafeInteger(park)||park!==result+8)return null;
 const instructionAt=address=>linked.allInstructions.some(i=>i.address===address);
 const word=address=>{try{return elf.view.getUint32(elf.offset(address),true);}catch{return null;}};
 // Exact linked ordinary disarm and park instructions, inspected only in ELF.
 if(word(result)!==0xfff00393||word(result+4)!==0x00733023||word(park)!==0x10500073)return null;
 if(!instructionAt(result)||!instructionAt(result+4)||!instructionAt(park))return null;
 return {...scope,result,park};
}

// Only the approved ordinary sentinel/count variants. No arbitrary CSR,
// device access, alternative handler, or non-progress test is authorised.
const positiveDeltas=[1000,10000,100000];
const sentinels=[["0x1234","0x5678"],["7","9"],["-1","0"]];
const counts=[0,1,3,5,9];
export function typedTimerInterruptScope(project){
 const files=scopedFiles(project);if(!files)return null;
 for(const delta of positiveDeltas){
  for(const [t0,t1] of sentinels){
   const expected=canonicalTrap.replace("DELTA,10000","DELTA,"+delta)
      .replace("li t0,0x1234","li t0,"+t0).replace("li t1,0x5678","li t1,"+t1);
   if(files.source===normalized(expected))return {kind:"trap",delta,sentinels:[t0,t1]};
  }
  for(const count of counts){
   if(files.source===normalized(canonicalCounter.replace("DELTA,10000","DELTA,"+delta).replace("COUNT,3","COUNT,"+count)))
      return {kind:"counter",delta,count};
  }
 }
 return null;
}
export function linkedTimerInterruptScope(project,elf,linked){
 const scope=typedTimerInterruptScope(project);if(!scope)return null;
 const symbols=[...elf.tables.values()].flat();
 const one=name=>{const found=symbols.filter(s=>s.name===name);return found.length===1?found[0]:null;};
 const result=one("inspect_result"),handler=one("handler"),park=one("park"),top=one("stack_top"),bottom=one("stack_bottom");
 if(!result||!handler||!park||!top||!bottom||top.value-bottom.value!==4096||top.value%16!==0)return null;
 const stack=elf.sections[bottom.section];
 if(!stack||stack.type!==8||(stack.flags&3)!==3||bottom.value<stack.address||top.value>stack.address+stack.size)return null;
 const word=address=>{try{return elf.view.getUint32(elf.offset(address),true);}catch{return null;}};
 const row=address=>linked.allInstructions.some(i=>i.address===address);
 const mret=scope.kind==="trap"?park.value-4:(one("putc")?.value??0)-4;
 if(![result.value,handler.value,park.value,mret].every(row)||word(handler.value)!==0xfe010113||word(mret)!==0x30200073||word(park.value)!==0x10500073)return null;
 const saved=handler.value+20;
 if(scope.kind==="trap"&&!row(saved))return null;
 return {...scope,result:result.value,handler:handler.value,park:park.value,mret,stackBottom:bottom.value,stackTop:top.value,...(scope.kind==="trap"?{saved}: {})};
}
