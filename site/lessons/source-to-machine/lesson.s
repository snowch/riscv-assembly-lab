.option norvc
.text
.globl _start
_start:
    li t0, 4097
    mv t1, t0
    addi t2, t1, 1
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
