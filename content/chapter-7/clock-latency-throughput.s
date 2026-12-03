.option norvc
.text
.globl _start
_start:
    addi t0,x0,7
    addi t1,x0,5
    add t2,t0,t1
    addi t2,t2,1
inspect_result:
    li a0,0
    li a7,2
    ecall
