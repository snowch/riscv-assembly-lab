.option norvc
.text
.globl _start
_start:
    li t0,0x3f800000
    fmv.w.x ft0,t0
    li t0,0x40400000
    fmv.w.x ft1,t0
    csrw fflags,zero
    fdiv.s ft2,ft0,ft1,rne
    csrr s0,fflags
    fmv.x.w s1,ft2
inspect_result:
    li a0,0
    li a7,2
    ecall
