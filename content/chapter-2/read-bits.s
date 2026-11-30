.option norvc
.text
.globl _start
_start:
    addi t0, x0, 0x2a
    addi t2, t0, 0x10
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
