// Copyright © 2026 Christopher Snow
// 12.5 technical-only ordinary positive timer polling scope. These exact
// comparison strings validate the visible submitted files; never substitute
// source, linker, or runtime bytes. Only newline normalization is permitted.
const canonicalSource=".option norvc\n.equ DELTA,10000\n.text\n.globl _start\n_start:\n    li t0,0x0200bff8\n    li t1,0x02004000\n    ld s0,0(t0)\n    li t2,DELTA\n    add s1,s0,t2\n    sd s1,0(t1)\nwait_tick:\n    ld s2,0(t0)\n    bltu s2,s1,wait_tick\ninspect_result:\n    li t2,-1\n    sd t2,0(t1)\npark:\n    wfi\n    j park\n";
const canonicalLinker="ENTRY(_start)\nMEMORY { RAM (rwx) : ORIGIN = 0x80000000, LENGTH = 128M }\nSECTIONS {\n  .text : { *(.text*) } > RAM\n  .rodata : { *(.rodata*) } > RAM\n  .data : { *(.data*) } > RAM\n  . = ALIGN(8);\n  .bss (NOLOAD) : { *(.bss*) *(COMMON) } > RAM\n  .stack (NOLOAD) : { . = ALIGN(16); stack_bottom = .; . += 4096; stack_top = .; } > RAM\n}\n";
const normalized=s=>typeof s==="string"?s.replace(/\r\n/g,"\n").trimEnd():null;
const deltas=[0,100,10000,100000];
export function typedTimerScope(project){
 if(project?.entry!=="lesson.s"||project.files?.length!==2||project.buildOptions?.target!=="bare-metal"||
    project.buildOptions.hartCount!==1||project.buildOptions.march!=="rv64ima_zicsr_zifencei"||
    project.buildOptions.mabi!=="lp64"||project.buildOptions.linkerScript!=="lab.ld"||
    project.buildOptions.assemblerRelax!==false||project.buildOptions.linkerRelax!==false)return null;
 const source=normalized(project.files.find(f=>f.name==="lesson.s")?.source);
 const linker=normalized(project.files.find(f=>f.name==="lab.ld")?.source);
 if(linker!==normalized(canonicalLinker))return null;
 const delta=deltas.find(d=>source===normalized(canonicalSource.replace("DELTA,10000","DELTA,"+d)));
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
