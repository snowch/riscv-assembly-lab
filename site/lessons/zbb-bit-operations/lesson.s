.option norvc
.option arch,+zbb
.text
.globl _start
_start:
.ifndef LAB_PICO2
    li t0,0x8000000000000001
.else
    li t0,0x80000001
.endif
    li t1,1
    cpop s0,t0
    clz s1,t0
    ctz s2,t0
    ror s3,t0,t1
inspect_result:
    li a0,0
.ifndef LAB_PICO2
    li a7,93
.else
    li a7,2
.endif
    ecall
