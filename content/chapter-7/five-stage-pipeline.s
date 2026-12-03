.option norvc
.text
.globl _start
_start:
    addi t0,x0,3
    addi t1,x0,4
    addi t2,x0,5
    addi t3,x0,6
inspect_result:
    li a0,0
    li a7,2
    ecall
