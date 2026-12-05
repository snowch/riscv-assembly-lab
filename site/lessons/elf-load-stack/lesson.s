.option norvc
.data
.balign 8
marker: .dword 0x1122334455667788
.text
.globl _start
_start:
    mv s0,sp
    mv s1,a0
    mv s2,a1
    andi s3,sp,15
    la t0,marker
.ifndef LAB_PICO2
    ld t2,0(t0)
.else
    lw t2,0(t0)
    lw t3,4(t0)
.endif
inspect_result:
    li a0,0
    li a7,2
    ecall
