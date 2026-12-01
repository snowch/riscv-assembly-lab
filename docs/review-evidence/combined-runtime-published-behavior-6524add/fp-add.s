.option norvc
.text
.globl _start
_start:
    la t0, lesson_data
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff3fc00000
    fmv.d.x ft0, t4
    li t4, 0xffffffff40100000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
inspect_result:
    li a0, 0
    li a7, 2
    ecall
.data
.balign 8
lesson_data:
    .zero 16
