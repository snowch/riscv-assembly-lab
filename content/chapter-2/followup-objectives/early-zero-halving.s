.option norvc
.text
.globl _start
_start:
    li t0,8
    li t1,-1
    li t2,0
loop:
    beqz t0,inspect_result
    beqz t1,inspect_result
    srli t0,t0,1
    addi t1,t1,-1
    addi t2,t2,1
    j loop
inspect_result:
    li a0,0
    li a7,2
    ecall
