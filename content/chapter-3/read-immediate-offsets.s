.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.data
.balign 8
words:
    .dword 0x1122334455667788, 0x0102030405060708, 0, 0x0badc0de
.text
.globl _start
_start:
    la t0, words
    addi t0,t0,8
    addi t1,x0,-8
.ifndef LAB_PICO2
    ld t2,-8(t0)
    sd t2,8(t0)
    ld t3,-8(t0)
    ld t4,0(t0)
    ld t5,8(t0)
    ld t6,16(t0)
.else
    lw t2,-8(t0)
    lw a3,-4(t0)
    sw t2,8(t0)
    sw a3,12(t0)
    lw t3,-8(t0)
    lw t4,0(t0)
    lw t5,8(t0)
    lw t6,16(t0)
.endif
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
