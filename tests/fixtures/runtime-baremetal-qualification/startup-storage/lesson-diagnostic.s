.option norvc
.section .rodata
.balign 8
init_image: .dword 0x1122334455667788
.bss
.balign 8
run_data: .skip 8
zero_data: .skip 8
.text
.globl _start
_start:
    la sp,stack_top
    la t0,init_image
    ld t1,0(t0)
    la t2,run_data
    sd t1,0(t2)
    la t3,zero_data
    li t4,-1
    sd t4,0(t3)
    sd zero,0(t3)
    ld s0,0(t2)
    ld s1,0(t3)
    andi s2,sp,15
inspect_result:
    j park
park:
    wfi
    j park
