# Actual xv6 user program; add exact binary32 1.5 + 2.25 = 3.75.
.option norvc
.text
.globl _start
_start:
    la t0, lesson_data
    flw ft0, 0(t0)
    flw ft1, 4(t0)
    fadd.s ft2, ft0, ft1
    fsw ft2, 8(t0)
    fmv.x.w t1, ft2
    lw t2, 8(t0)
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
.data
.align 3
lesson_data:
    .word 0x3fc00000, 0x40100000, 0
