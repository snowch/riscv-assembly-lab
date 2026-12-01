.option norvc
.text
.globl _start
_start:
    li t0,0xb4
    li t1,5
    andi t2,t1,7
    slli t2,t2,4
    andi t3,t0,0x8f
    or t2,t3,t2
inspect_result:
    li a0,0
    li a7,2
    ecall
