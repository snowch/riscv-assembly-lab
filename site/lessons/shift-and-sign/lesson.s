.option norvc
.text
.globl _start
_start:
    li t0, -8
    li t1, 2
    sll t2, t0, t1
    srl t3, t0, t1
    sra t4, t0, t1
    srli t5, t0, 2
    srai t6, t0, 2
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
