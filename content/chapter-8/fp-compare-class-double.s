.option norvc
.text
.globl _start
_start:
    fmv.d.x ft0,zero
    li t0,0x8000000000000000
    fmv.d.x ft1,t0
    li t0,0x7ff8000000000000
    fmv.d.x ft2,t0
    li t0,0x3ff0000000000000
    fmv.d.x ft3,t0
    li t0,0x0000000000000001
    fmv.d.x ft4,t0
    csrw fflags,zero
    feq.d s0,ft0,ft1
    csrr s1,fflags
    csrw fflags,zero
    feq.d s2,ft2,ft3
    csrr s3,fflags
    csrw fflags,zero
    flt.d s4,ft2,ft3
    csrr s5,fflags
    fclass.d s6,ft1
    fclass.d s7,ft4
    fclass.d s8,ft2
inspect_result:
    li a0,0
    li a7,2
    ecall
