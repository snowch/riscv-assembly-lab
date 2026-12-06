# Software write policy: change POLICY 0=WB/WA, 1=WT/WA, 2=WT/NWA; edit four operations (high bit=write, lower seven bits=offset). Count fills and writes, not physical bus traffic.
.option norvc
.data
.balign 4
slots: .word -1,0,-1,0,-1,0,-1,0
ops: .byte 128,136,64,0
.text
.globl _start
_start:
    li s0,0  # POLICY
    la s1,ops
    li s2,4
    li s3,0
    li s4,0
loop:
    lbu t0,0(s1)
    srli t1,t0,7
    andi t0,t0,127
    srli t0,t0,4
    andi t2,t0,3
    slli t2,t2,3
    la t3,slots
    add t3,t3,t2
    lw t4,0(t3)
    beq t4,t0,hit
    beqz t1,allocate
    li t5,2
    bne s0,t5,allocate
    addi s4,s4,1
    j next
allocate:
    lw t5,4(t3)
    add s4,s4,t5
    addi s3,s3,1
    sw t0,0(t3)
    sw zero,4(t3)
hit:
    beqz t1,next
    bnez s0,through
    li t5,1
    sw t5,4(t3)
    j next
through:
    addi s4,s4,1
next:
    addi s1,s1,1
    addi s2,s2,-1
    bnez s2,loop
inspect_result:
    li a0,0
    li a7,2
    ecall
