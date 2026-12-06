# Integer bit transfer: edit the binary32 word and two binary64 words. Copy their raw bits into a separate buffer; no FPR or NaN-boxing.
.option norvc
.data
.balign 4
raw: .word 0x3fc00000,0,0xc0040000
destination: .zero 12
guard: .word 0x12345678
.text
.globl _start
_start:
    la t0,raw
    la t1,destination
    lw t2,0(t0)
    lw t3,4(t0)
    lw t4,8(t0)
    sw t2,0(t1)
    sw t3,4(t1)
    sw t4,8(t1)
inspect_result:
    li a0,0
    li a7,2
    ecall
