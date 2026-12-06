# Software line model: edit five byte offsets (0–63) and choose line shift 3, 4 or 5. Count distinct lines and reuse, not physical cache hits.
.option norvc
.data
addresses: .byte 0,8,16,24,0
.text
.globl _start
_start:
    la t0,addresses
    li t1,5
    li t2,4
    li s0,0
    li s1,0
    li s2,0
loop:
    lbu t3,0(t0)
    andi t3,t3,63
    srl t3,t3,t2
    li t4,1
    sll t4,t4,t3
    and t5,s0,t4
    bnez t5,hit
    or s0,s0,t4
    addi s1,s1,1
    j next
hit:
    addi s2,s2,1
next:
    addi t0,t0,1
    addi t1,t1,-1
    bnez t1,loop
inspect_result:
    li a0,0
    li a7,2
    ecall
