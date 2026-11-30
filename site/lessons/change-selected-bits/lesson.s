.option norvc
.text
.globl _start
_start:
    li t0, 0xb4
    andi t1, t0, 0x20
    ori t2, t0, 0x01
    andi t3, t2, -33
    xori t4, t3, 0x04
    li t5, 0x20
    and t6, t0, t5
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
