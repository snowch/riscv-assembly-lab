.option norvc
.text
.globl _start
_start:
    li t0,128
    li t1,3
    mv t2,t0
    mv t3,t1
loop:
    beqz t3,inspect_result
    srli t2,t2,1
    addi t3,t3,-1
    j loop
inspect_result:
    li a0,0
    li a7,2
    ecall
