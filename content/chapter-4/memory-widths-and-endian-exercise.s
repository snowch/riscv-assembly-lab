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
    li a2, 0x0123456789abcdef
before_load:
    lbu t1,0(t0)
    lbu t2,0(t0)
    lhu t3,2(t0)
    lhu t4,2(t0)
    lwu t5,4(t0)
    lwu t6,4(t0)
    ld s1,0(t0)
before_store:
    sd a2,8(t0)
    sb a2,10(t0)
    sh a2,12(t0)
    sw a2,16(t0)
    ld s2,8(t0)
    ld s3,16(t0)
    ld s4,24(t0)
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
