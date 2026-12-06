# Software cache: change seven byte offsets (0–127); compare four direct slots with two sets of two LRU slots. Counts are software-model misses.
.option norvc
.data
.balign 4
direct: .word -1,-1,-1,-1
ways: .word -1,-1,-1,-1
addresses: .byte 0,64,0,64,32,0,64
.text
.globl _start
_start:
    la s0,addresses
    li s1,7
    li s2,0
    li s3,0
loop:
    lbu t0,0(s0)
    srli t0,t0,4
    andi t1,t0,3
    la t2,direct
    slli t1,t1,2
    add t2,t2,t1
    lw t3,0(t2)
    beq t3,t0,direct_hit
    sw t0,0(t2)
    addi s2,s2,1
direct_hit:
    andi t1,t0,1
    slli t1,t1,3
    la t2,ways
    add t2,t2,t1
    lw t3,0(t2)
    lw t4,4(t2)
    beq t3,t0,next
    beq t4,t0,promote
    addi s3,s3,1
promote:
    sw t3,4(t2)
    sw t0,0(t2)
next:
    addi s0,s0,1
    addi s1,s1,-1
    bnez s1,loop
inspect_result:
    li a0,0
    li a7,2
    ecall
