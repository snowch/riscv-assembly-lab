.option norvc
.text
.globl _start
_start:
    li t0,0x3ff0000000000000
    fmv.d.x ft0,t0
    li t0,0x3ca0000000000000
    fmv.d.x ft1,t0
    csrw fflags,zero
    fadd.d ft2,ft0,ft1,rne
    csrr s0,fflags
    fmv.x.d s1,ft2
    csrw fflags,zero
    fadd.d ft3,ft0,ft1,rup
    csrr s2,fflags
    fmv.x.d s3,ft3
    flt.d s4,ft2,ft3
    fcvt.w.d s5,ft3,rtz
    csrr s6,fflags
inspect_result:
    li a0,0
    li a7,2
    ecall
