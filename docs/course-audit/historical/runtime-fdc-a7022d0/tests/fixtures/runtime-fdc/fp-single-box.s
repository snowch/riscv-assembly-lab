# RV64D has FLEN=64: loading binary32 +1.5 must set upper 32 bits to ones.
# FMV.X.D copies all 64 bits to an observable integer register.
.option norvc
.text
.globl _start
_start:
    la t0, lesson_data
    flw ft0, 0(t0)
    fmv.x.d t1, ft0
    fsd ft0, 8(t0)
    ld t2, 8(t0)
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
.data
.align 3
lesson_data:
    .word 0x3fc00000, 0
    .dword 0
