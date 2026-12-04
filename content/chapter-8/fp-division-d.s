.option norvc
.text
.globl _start
_start:
    li t0,0x3ff0000000000000
    fmv.d.x ft0,t0
    li t0,0x4008000000000000
    fmv.d.x ft1,t0
    csrw fflags,zero
    fdiv.d ft2,ft0,ft1,rne
    csrr s0,fflags
    fmv.x.d s1,ft2
inspect_result:
    li a0,0
    li a7,2
    ecall
