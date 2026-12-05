.option norvc
.data
.balign 8
marker: .dword 0x123456789abcdef0
.bss
.balign 8
scratch: .skip 8
.text
.globl _start
_start:
.ifndef LAB_PICO2
    la sp,stack_top
.else
    # Use the aligned SDK stack.
.endif
    la t0,marker
    la t1,scratch
.ifndef LAB_PICO2
    ld t2,0(t0)
    sd t2,0(t1)
    ld t3,0(t1)
.else
    lw t2,0(t0)
    lw t4,4(t0)
    sw t2,0(t1)
    sw t4,4(t1)
    lw t3,0(t1)
.endif
inspect_result:
.ifndef LAB_PICO2
    j inspect_result
.else
    li a0,0
    li a7,2
    ecall
.endif
