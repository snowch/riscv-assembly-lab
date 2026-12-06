.option norvc
.data
.balign 8
block:
    .dword 0x80ff807f8001ff80
scratch:
    .dword 0x1122334455667788
whole:
    .dword 0xfedcba9876543210
guard:
    .dword 0x0badc0de55aa33cc
.text
.globl _start
_start:
    la t0, block
.equ STORE_VALUE, 0x0123456789abcdef
.ifndef LAB_PICO2
    li a2, STORE_VALUE
.else
    li a2, (STORE_VALUE & 0xffffffff)
    li a3, ((STORE_VALUE >> 32) & 0xffffffff)
.endif
before_load:
    lb t1,0(t0)
    lbu t2,0(t0)
    lh t3,2(t0)
    lhu t4,2(t0)
    lw t5,4(t0)
.ifndef LAB_PICO2
    lwu t6,4(t0)
    ld s1,0(t0)
.endif
before_store:
    sb a2,8(t0)
    sh a2,10(t0)
    sw a2,12(t0)
.ifndef LAB_PICO2
    sd a2,16(t0)
    ld s2,8(t0)
    ld s3,16(t0)
    ld s4,24(t0)
.else
    sw a2,16(t0)
    sw a3,20(t0)
.endif
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
