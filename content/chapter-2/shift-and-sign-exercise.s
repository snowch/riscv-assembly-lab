.option norvc
.text
.globl _start
_start:
    li t0, -9
    li t1, 2
    sra t2, t0, t1
    srl t3, t0, t1
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
