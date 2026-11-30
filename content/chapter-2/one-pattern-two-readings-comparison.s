.option norvc
.text
.globl _start
_start:
    li t0, 0xfb
    addi t2, t0, 0
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
