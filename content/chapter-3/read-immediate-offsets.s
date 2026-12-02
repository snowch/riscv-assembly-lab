.option norvc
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
    ld t2,-8(t0)
    sd t2,8(t0)
    ld t3,-8(t0)
    ld t4,0(t0)
    ld t5,8(t0)
    ld t6,16(t0)
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
