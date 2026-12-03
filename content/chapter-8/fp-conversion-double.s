.option norvc
.text
.globl _start
_start:
    li t0,0x4004000000000000
    fmv.d.x ft0,t0
    csrw fflags,zero
    fcvt.w.d s1,ft0,rne
    csrr s0,fflags
    csrw fflags,zero
    fcvt.w.d s3,ft0,rmm
    csrr s2,fflags
inspect_result:
    li a0,0
    li a7,2
    ecall
