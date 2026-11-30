.option norvc
.text
.globl _start
_start:
    li t0, -1
    li t1, 1
    slt t2, t0, t1
    sltu t3, t0, t1
    slti t4, t0, 0
    sltiu t5, t0, -1
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
