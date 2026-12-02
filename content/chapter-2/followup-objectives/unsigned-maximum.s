.option norvc
.text
.globl _start
_start:
    li t0,7
    li t1,9
    mv t2,t0
    bgeu t0,t1,inspect_result
    mv t2,t1
inspect_result:
    li a0,0
    li a7,2
    ecall
