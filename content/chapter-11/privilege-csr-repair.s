.option norvc
.text
.globl _start
_start:
    li t2,17
arithmetic_here:
    addi t2,x0,23
inspect_result:
    li a0,0
    li a7,2
    ecall
