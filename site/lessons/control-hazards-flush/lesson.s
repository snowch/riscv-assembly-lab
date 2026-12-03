.option norvc
.text
.globl _start
_start:
    li t0,3
    li t1,0
loop:
    addi t1,t1,1
    addi t0,t0,-1
    bnez t0,loop
inspect_result:
    li a0,0
    li a7,2
    ecall
