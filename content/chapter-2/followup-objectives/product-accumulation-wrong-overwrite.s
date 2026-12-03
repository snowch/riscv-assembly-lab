.option norvc
.text
.globl _start
_start:
    li t0,7
    li t1,5
    li t2,10
    mul t2,t0,t1
inspect_result:
    li a0,0
    li a7,2
    ecall
