.option norvc
.text
.globl _start
_start:
    addi t0, x0, 3
    addi t1, x0, 4
    add  t2, t0, t1
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
