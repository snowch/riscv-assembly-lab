# Software predictors: change the twelve T=1/N=0 outcomes. Count misses, not hardware branch prediction.
.option norvc
.data
outcomes: .byte 1,1,1,0,1,1,1,0,1,1,1,0
.text
.globl _start
_start:
    la t0,outcomes
    li t1,12
    li s0,0
    li s1,0
    li s2,0
    li s3,0
loop:
    lbu t2,0(t0)
    andi t2,t2,1
    beq s0,t2,one_hit
    addi s2,s2,1
one_hit:
    mv s0,t2
    srli t3,s1,1
    beq t3,t2,two_hit
    addi s3,s3,1
two_hit:
    beqz t2,not_taken
    li t4,3
    beq s1,t4,next
    addi s1,s1,1
    j next
not_taken:
    beqz s1,next
    addi s1,s1,-1
next:
    addi t0,t0,1
    addi t1,t1,-1
    bnez t1,loop
inspect_result:
    li a0,0
    li a7,2
    ecall
