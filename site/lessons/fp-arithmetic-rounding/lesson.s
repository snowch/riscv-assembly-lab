.option norvc
.text
.globl _start
_start:
    li t0,0x3f800000
    fmv.w.x ft0,t0
    li t0,0x33800000
    fmv.w.x ft1,t0
    csrw fflags,zero
    fadd.s ft2,ft0,ft1,rne
    csrr s0,fflags
    fmv.x.w s1,ft2
    csrw fflags,zero
    fadd.s ft3,ft0,ft1,rup
    csrr s2,fflags
    fmv.x.w s3,ft3
    flt.s s4,ft2,ft3
    fcvt.w.s s5,ft3,rtz
    csrr s6,fflags
inspect_result:
    li a0,0
    li a7,2
    ecall
