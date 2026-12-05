// Copyright © 2026 Christopher Snow
// Ordinary 12.2–12.4 exact complete typed source guards. These comparison
// strings validate submitted files; they never replace source or artifacts.
const startupDual=".option norvc\n.section .rodata\n.balign 8\ninit_image: .dword 0x1122334455667788\n.bss\n.balign 8\nrun_data: .skip 8\nzero_data: .skip 8\n.text\n.globl _start\n_start:\n.ifndef LAB_PICO2\n    la sp,stack_top\n.else\n    # Use the aligned SDK stack.\n.endif\n    la t0,init_image\n.ifndef LAB_PICO2\n    ld t1,0(t0)\n    la t2,run_data\n    sd t1,0(t2)\n.else\n    lw t1,0(t0)\n    lw t4,4(t0)\n    la t2,run_data\n    sw t1,0(t2)\n    sw t4,4(t2)\n.endif\n    la t3,zero_data\n.ifndef LAB_PICO2\n    sd zero,0(t3)\n.else\n    sw zero,0(t3)\n    sw zero,4(t3)\n.endif\n.ifndef LAB_PICO2\n    ld s0,0(t2)\n    ld s1,0(t3)\n.else\n    lw s0,0(t2)\n    lw s1,0(t3)\n.endif\n    andi s2,sp,15\ninspect_result:\n.ifndef LAB_PICO2\n    j park\n.else\n    li a0,0\n    li a7,2\n    ecall\n.endif\npark:\n    wfi\n    j park\n";
const startup=".option norvc\n.section .rodata\n.balign 8\ninit_image: .dword 0x1122334455667788\n.bss\n.balign 8\nrun_data: .skip 8\nzero_data: .skip 8\n.text\n.globl _start\n_start:\n    la sp,stack_top\n    la t0,init_image\n    ld t1,0(t0)\n    la t2,run_data\n    sd t1,0(t2)\n    la t3,zero_data\n    sd zero,0(t3)\n    ld s0,0(t2)\n    ld s1,0(t3)\n    andi s2,sp,15\ninspect_result:\n    j park\npark:\n    wfi\n    j park\n";
const placementDual=".option norvc\n.data\n.balign 8\nmarker: .dword 0x123456789abcdef0\n.bss\n.balign 8\nscratch: .skip 8\n.text\n.globl _start\n_start:\n.ifndef LAB_PICO2\n    la sp,stack_top\n.else\n    # Use the aligned SDK stack.\n.endif\n    la t0,marker\n    la t1,scratch\n.ifndef LAB_PICO2\n    ld t2,0(t0)\n    sd t2,0(t1)\n    ld t3,0(t1)\n.else\n    lw t2,0(t0)\n    lw t4,4(t0)\n    sw t2,0(t1)\n    sw t4,4(t1)\n    lw t3,0(t1)\n.endif\ninspect_result:\n.ifndef LAB_PICO2\n    j inspect_result\n.else\n    li a0,0\n    li a7,2\n    ecall\n.endif\n";
const placement=".option norvc\n.data\n.balign 8\nmarker: .dword 0x123456789abcdef0\n.bss\n.balign 8\nscratch: .skip 8\n.text\n.globl _start\n_start:\n    la sp,stack_top\n    la t0,marker\n    la t1,scratch\n    ld t2,0(t0)\n    sd t2,0(t1)\n    ld t3,0(t1)\ninspect_result:\n    j inspect_result\n";
const uartDual=".option norvc\n.text\n.globl _start\n_start:\n.ifndef LAB_PICO2\n    la sp,stack_top\n.else\n    li a0,0x40070000\n    li a1,115200\n    call uart_init\n    mv s1,a0\n    li a0,0\n    li a1,2\n    call gpio_set_function\n    li s0,0\n    li s2,0\n    li s3,-1\n.endif\n    li a0,65\n    jal ra,putc\n    li a0,10\n    jal ra,putc\ninspect_result:\n.ifndef LAB_PICO2\n    j park\n.else\n    li a0,0\n    li a7,2\n    ecall\n.endif\nputc:\n.ifdef LAB_PICO2\n    li t0,0x40070000\n    li t2,1000000\npoll_tx:\n    lw t1,0x18(t0)\n    andi t1,t1,0x20\n    beqz t1,send\n    addi t2,t2,-1\n    bnez t2,poll_tx\n    li s2,1\n    ret\nsend:\n    sw a0,0(t0)\n    bnez s0,count_write\n    mv s3,a0\ncount_write:\n    addi s0,s0,1\n    ret\n.else\n    li t0,0x10000000\npoll_tx:\n    lbu t1,5(t0)\n    andi t1,t1,0x20\n    beqz t1,poll_tx\n    sb a0,0(t0)\n    ret\n.endif\npark:\n    wfi\n    j park\n";
const uart=".option norvc\n.text\n.globl _start\n_start:\n    la sp,stack_top\n    li a0,65\n    jal ra,putc\n    li a0,10\n    jal ra,putc\ninspect_result:\n    j park\nputc:\n    li t0,0x10000000\npoll_tx:\n    lbu t1,5(t0)\n    andi t1,t1,0x20\n    beqz t1,poll_tx\n    sb a0,0(t0)\n    ret\npark:\n    wfi\n    j park\n";
const linker="ENTRY(_start)\nMEMORY { RAM (rwx) : ORIGIN = 0x80000000, LENGTH = 128M }\nSECTIONS {\n  .text : { *(.text*) } > RAM\n  .rodata : { *(.rodata*) } > RAM\n  .data : { *(.data*) } > RAM\n  . = ALIGN(8);\n  .bss (NOLOAD) : { *(.bss*) *(COMMON) } > RAM\n  .stack (NOLOAD) : { . = ALIGN(16); stack_bottom = .; . += 4096; stack_top = .; } > RAM\n}\n";
const normal=s=>typeof s==="string"?s.replace(/\r\n/g,"\n").trimEnd():null;
const linkNormal=s=>normal(s)?.replace(/\s+/g," ");
const imageValues=["0x1122334455667788","0","-1","0x0102030405060708","0x8000000000000000"];
const markerValues=["0x123456789abcdef0","0","-1"];
const alignments=[8,32,64,256];
const alignmentPairs=[[null,null],...alignments.flatMap(n=>[[n,null],[null,n],[n,n]])];
function scopedFiles(project){
 if(project?.entry!=="lesson.s"||project.files?.length!==2||project.buildOptions?.target!=="bare-metal"||
    project.buildOptions.hartCount!==1||project.buildOptions.march!=="rv64ima_zicsr_zifencei"||
    project.buildOptions.mabi!=="lp64"||project.buildOptions.linkerScript!=="lab.ld"||
    project.buildOptions.assemblerRelax!==false||project.buildOptions.linkerRelax!==false)return null;
 return {source:normal(project.files.find(f=>f.name==="lesson.s")?.source),linker:linkNormal(project.files.find(f=>f.name==="lab.ld")?.source)};
}
function placementLinker(data,bss){
 let result=linker;
 if(data!==null)result=result.replace(".data : { *(.data*) }",".data : { . = ALIGN("+data+"); *(.data*) }");
 if(bss!==null)result=result.replace(".bss (NOLOAD) : { *(.bss*) *(COMMON) }",".bss (NOLOAD) : { . = ALIGN("+bss+"); *(.bss*) *(COMMON) }");
 return linkNormal(result);
}
export function typedStorageScope(project){
 const files=scopedFiles(project);if(!files)return null;
 if(files.linker===linkNormal(linker)){
  const image=imageValues.find(v=>[startup,startupDual].some(source=>files.source===normal(source.replace("0x1122334455667788",v))));
  if(image!==undefined)return {kind:"startup",image};
  if([65,66,48,90,32].some(byte=>[uart,uartDual].some(source=>files.source===normal(source.replace("li a0,65","li a0,"+byte)))))return {kind:"uart"};
 }
 const marker=markerValues.find(v=>[placement,placementDual].some(source=>files.source===normal(source.replace("0x123456789abcdef0",v))));
 if(marker!==undefined)for(const [dataAlignment,bssAlignment] of alignmentPairs)
  if(files.linker===placementLinker(dataAlignment,bssAlignment))return {kind:"placement",marker,dataAlignment,bssAlignment};
 return null;
}
export function linkedStorageScope(project,elf,linked,segments){
 const scope=typedStorageScope(project);if(!scope)return null;
 const symbols=[...elf.tables.values()].flat();
 const one=name=>{const found=symbols.filter(s=>s.name===name);return found.length===1?found[0]:null;};
 const entry=one("_start"),result=one("inspect_result"),top=one("stack_top"),bottom=one("stack_bottom");
 if(!entry||!result||!top||!bottom||elf.entry!==entry.value||top.value-bottom.value!==4096||top.value%16!==0)return null;
 const stack=elf.sections[bottom.section];
 if(!stack||stack.name!==".stack"||stack.type!==8||(stack.flags&3)!==3||bottom.value<stack.address||top.value>stack.address+stack.size)return null;
 const row=a=>linked.allInstructions.some(i=>i.address===a);
 const word=a=>{try{return elf.view.getUint32(elf.offset(a),true);}catch{return null;}};
 if(!row(entry.value)||!row(result.value))return null;
 const common={...scope,entry:entry.value,result:result.value,stackTop:top.value,stackBottom:bottom.value};
 if(scope.kind==="uart"){
  const poll=one("poll_tx"),park=one("park");if(!poll||!park)return null;
  const lsr=poll.value,mask=lsr+4,branch=lsr+8,write=lsr+12;
  if(![lsr,mask,branch,write,park.value].every(row)||word(lsr)!==0x0052c303||word(mask)!==0x02037313||word(write)!==0x00a28023||word(park.value)!==0x10500073)return null;
  return {...common,park:park.value,lsr,mask,branch,write};
 }
 const bind=(name,sectionName,type,writable)=>{
  const s=one(name),sec=s&&elf.sections[s.section];
  if(!s||!sec||sec.name!==sectionName||sec.type!==type||(sec.flags&2)!==2||Boolean(sec.flags&1)!==writable||
      s.value%8!==0||s.value<sec.address||s.value+8>sec.address+sec.size||
      !segments.some(seg=>s.value>=seg.address&&s.value+8<=seg.address+seg.memorySize&&(!writable||Boolean(seg.flags&2))))return null;
  return {name,address:s.value,extent:8,section:sectionName};
 };
 const words=scope.kind==="startup"?[bind("init_image",".rodata",1,false),bind("run_data",".bss",8,true),bind("zero_data",".bss",8,true)]:
  [bind("marker",".data",1,true),bind("scratch",".bss",8,true)];
 if(words.some(w=>!w)||words.some((w,i)=>words.slice(i+1).some(z=>w.address<z.address+8&&z.address<w.address+8)))return null;
 if(scope.kind==="placement"){
  if(word(result.value)!==0x0000006f||
      scope.dataAlignment!==null&&words[0].address%scope.dataAlignment!==0||
      scope.bssAlignment!==null&&words[1].address%scope.bssAlignment!==0)return null;
  return {...common,words,held:true,park:result.value};
 }
 const park=one("park");if(!park||!row(park.value)||word(park.value)!==0x10500073)return null;
 return {...common,words,park:park.value};
}
