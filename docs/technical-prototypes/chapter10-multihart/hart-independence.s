# Technical fixture, the full source for direct browser core diagnosis.
.option norvc
.data
.balign 8
shared: .dword 0x1122334455667788

.text
.globl _start
_start:
    csrr s0,mhartid
    la s1,shared
    addi s2,s0,16
    csrw mscratch,s2
    bnez s0,hart1_write

hart0_read:
    ld t0,0(s1)
    li t1,101
    sd t1,0(s1)
hart0_done:
    j hart0_done

hart1_write:
    li t1,99
    sd t1,0(s1)
hart1_read:
    ld t0,0(s1)
hart1_done:
    j hart1_done
