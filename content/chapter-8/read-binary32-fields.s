.option norvc
.text
.globl _start
_start:
    li t0,0x3fc00000
    srli t1,t0,31
    andi t1,t1,1
    srli t2,t0,23
    andi t2,t2,255
    li t3,0x007fffff
    and t3,t0,t3
inspect_result:
    li a0,0
    li a7,2
    ecall
