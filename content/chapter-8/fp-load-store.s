.option norvc
.data
.balign 8
src_s: .word 0x3fc00000
guard: .word 0x11223344
src_d: .dword 0xc004000000000000
dst_s: .word 0
guard2: .word 0x55667788
dst_d: .dword 0
.text
.globl _start
_start:
    la t0,src_s
    flw ft0,0(t0)
    fld ft1,8(t0)
    fsw ft0,16(t0)
    fsd ft1,24(t0)
    fmv.x.d t1,ft0
    fmv.x.d t2,ft1
inspect_result:
    li a0,0
    li a7,2
    ecall
