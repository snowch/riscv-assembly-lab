.option norvc
.text
.globl _start
_start:
    li t0, 0x000000007fffffff
    li t1, 1
    addw t2, t0, t1
    add t3, t0, t1
    subw t4, t0, t1
    addiw t5, t2, -1
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
