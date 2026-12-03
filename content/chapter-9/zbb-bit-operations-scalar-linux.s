.option norvc
.text
.globl _start
_start:
    li t0,0x8000000000000001
    mv t2,t0
    li s0,0
count_loop:
    beqz t2,count_done
    andi t3,t2,1
    add s0,s0,t3
    srli t2,t2,1
    j count_loop
count_done:
    li s2,64
    beqz t0,inspect_result
    mv t2,t0
    li s2,0
trailing_loop:
    andi t3,t2,1
    bnez t3,inspect_result
    addi s2,s2,1
    srli t2,t2,1
    j trailing_loop
inspect_result:
    li a0,0
    li a7,93
    ecall
