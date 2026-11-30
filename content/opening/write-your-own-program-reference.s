.option norvc
.text
.globl _start
_start:
    addi t0, x0, 7
    addi t1, x0, 5
    addi t3, x0, 9
    add t2, t0, t1
    add t2, t2, t3
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
