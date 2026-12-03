.option norvc
.data
.balign 8
params: .dword 0x4000000000000000,0x4008000000000000,0x3ff0000000000000
.text
.globl _start
_start:
    la t0,params
    fld ft0,0(t0)
    fld ft1,8(t0)
    fld ft2,16(t0)
    csrw fflags,zero
    fmul.d ft3,ft0,ft1,rne
    fadd.d ft3,ft3,ft2,rne
    csrr t1,fflags
    fmv.x.d t2,ft3
inspect_result:
    li a0,0
    li a7,2
    ecall
