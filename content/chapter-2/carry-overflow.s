.option norvc
.text
.globl _start
_start:
    li t0, 0xffffffffffffffff
    li t1, 1
    add t2, t0, t1
    sltu t3, t2, t0
    slt t4, t0, x0
    slt t5, t1, x0
    slt t6, t2, x0
    xor t4, t4, t6
    xor t5, t5, t6
    and t4, t4, t5
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
