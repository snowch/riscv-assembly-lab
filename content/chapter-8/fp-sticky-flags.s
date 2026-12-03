.option norvc
.text
.globl _start
_start:
    li t0,0x3ff0000000000000
    fmv.d.x ft0,t0
    fmv.d.x ft1,zero
    li t0,0x4008000000000000
    fmv.d.x ft2,t0
    csrw fflags,zero
    fdiv.d ft3,ft0,ft1,rne
    csrr s0,fflags
    fdiv.d ft4,ft0,ft2,rne
    csrr s1,fflags
    csrw fflags,zero
    csrr s2,fflags
inspect_result:
    li a0,0
    li a7,2
    ecall
