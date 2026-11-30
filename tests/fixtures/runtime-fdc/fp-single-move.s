# Actual xv6 user program; transfer binary32 -1.5 through floating register/memory.
.option norvc
.text
.globl _start
_start:
    la t0, lesson_data
    flw ft0, 0(t0)
    fsw ft0, 4(t0)
    fmv.x.w t1, ft0
    lw t2, 4(t0)
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
.data
.align 3
lesson_data:
    .word 0xbfc00000, 0
