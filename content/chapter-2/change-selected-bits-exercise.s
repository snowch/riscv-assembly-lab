.option norvc
.text
.globl _start
_start:
    li t0, 0xb4
    xori t2, t0, 1
    andi t2, t2, 0xdf
    ori t2, t2, 4
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
