.option norvc
.data
.balign 4
samples:
    .word 0xffffffff
    .word 1
    .word 0x80000000
    .word 7
    .word 0
    .word 0
    .word 0
    .word 0
.text
.globl _start
_start:
    la t0,samples
    li t1,4
    li t2,2
    li t3,0
    li t4,0
    li s1,0
    li s2,0
    bgeu t2,t1,sum_loop
    slli t5,t2,2
    add t5,t0,t5
inspect_index:
    lwu s1,0(t5)
    li s2,1
sum_loop:
    bgeu t3,t1,inspect_result
    slli t5,t3,2
    add t5,t0,t5
inspect_sample:
    lwu t6,0(t5)
    add t4,t4,t6
    addi t3,t3,1
    j sum_loop
inspect_result:
    li a0,0
    li a7,2
    ecall
