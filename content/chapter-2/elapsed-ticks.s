.option norvc
.text
.globl _start
_start:
    li t0, 0xfffffffffffffffe
    li t1, 3
    sub t2, t1, t0
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
