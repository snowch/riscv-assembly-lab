# Exact halfway case: 1.0 + 2^-53, round toward +infinity.
# RISC-V RUP must produce the next representable binary64 above 1.0.
.option norvc
.text
.globl _start
_start:
    la t0, lesson_data
    fld ft0, 0(t0)
    fld ft1, 8(t0)
    fadd.d ft2, ft0, ft1, rup
    fsd ft2, 16(t0)
    fmv.x.d t1, ft2
    ld t2, 16(t0)
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
.data
.align 3
lesson_data:
    .dword 0x3ff0000000000000, 0x3ca0000000000000, 0
