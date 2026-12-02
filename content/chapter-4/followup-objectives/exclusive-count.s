.option norvc
.text
.globl _start
_start:
    li t0,5
    li t1,0
    li t2,0
loop:
    bgeu t1,t0,inspect_result
    add t2,t2,t1
    addi t1,t1,1
    j loop
inspect_result:
    li a0,0
    li a7,2
    ecall
