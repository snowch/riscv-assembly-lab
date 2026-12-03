.option norvc
.option arch,+zbb
.text
.globl _start
_start:
    li t0,0x8000000000000001
    li t1,1
    cpop s0,t0
    clz s1,t0
    ctz s2,t0
    ror s3,t0,t1
inspect_result:
    li a0,0
    li a7,93
    ecall
