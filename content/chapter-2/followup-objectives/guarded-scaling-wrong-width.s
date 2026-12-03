.option norvc
.text
.globl _start
_start:
    li t0,1
    li t1,3
    li t2,0
    beqz t1,inspect_result
    li t3,100
    mulw t3,t0,t3
    divu t2,t3,t1
inspect_result:
    li a0,0
    li a7,2
    ecall
