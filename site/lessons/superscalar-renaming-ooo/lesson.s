.option norvc
.text
.globl _start
_start:
    li t0,3
    li t1,4
    li t2,5
    li t3,6
begin:
    mul t4,t0,t1
    add t5,t2,t3
    add t6,t4,t0
    add a1,t5,t1
inspect_result:
    li a0,0
    li a7,2
    ecall
