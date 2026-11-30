.option norvc
.text
.globl _start
_start:
    li t0, 7
    li t1, 5
    add t2, t0, t1
    addi t3, t2, -3
    sub t4, t3, t1
    add x0, t0, t1
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
