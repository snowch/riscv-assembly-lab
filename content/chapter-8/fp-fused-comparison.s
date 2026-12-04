.option norvc
.text
.globl _start
_start:
    li t0,0x3f800001
    fmv.w.x ft0,t0
    li t0,0x3f7ffffe
    fmv.w.x ft1,t0
    li t0,0xbf800000
    fmv.w.x ft2,t0
    csrw fflags,zero
    fmul.s ft3,ft0,ft1,rne
    fadd.s ft3,ft3,ft2,rne
    csrr s0,fflags
    fmv.x.w s2,ft3
    csrw fflags,zero
    fmadd.s ft4,ft0,ft1,ft2,rne
    csrr s1,fflags
    fmv.x.w s3,ft4
inspect_result:
    li a0,0
    li a7,2
    ecall
