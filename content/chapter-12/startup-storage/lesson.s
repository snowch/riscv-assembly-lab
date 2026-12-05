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
.ifndef LAB_PICO2
    la sp,stack_top
.else
    # Use the aligned SDK stack.
.endif
    la t0,init_image
.ifndef LAB_PICO2
    ld t1,0(t0)
    la t2,run_data
    sd t1,0(t2)
.else
    lw t1,0(t0)
    lw t4,4(t0)
    la t2,run_data
    sw t1,0(t2)
    sw t4,4(t2)
.endif
    la t3,zero_data
.ifndef LAB_PICO2
    sd zero,0(t3)
.else
    sw zero,0(t3)
    sw zero,4(t3)
.endif
.ifndef LAB_PICO2
    ld s0,0(t2)
    ld s1,0(t3)
.else
    lw s0,0(t2)
    lw s1,0(t3)
.endif
    andi s2,sp,15
inspect_result:
.ifndef LAB_PICO2
    j park
.else
    li a0,0
    li a7,2
    ecall
.endif
park:
    wfi
    j park
