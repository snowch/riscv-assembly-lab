.option norvc
.text
.globl _start
_start:
    addi t0, x0, 5
    not t1, t0
    addi t2, t1, 1
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
