.option norvc
.text
.globl _start
_start:
    li t0,7
    li t1,5
    li t2,10
    mul t3,t0,t1
    add t2,t2,t3
inspect_result:
    li a0,0
    li a7,2
    ecall
