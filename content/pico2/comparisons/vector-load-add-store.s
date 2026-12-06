# Scalar equivalent for four 32-bit array lanes: edit the two four-element input lists. Actual individual loads, additions, and stores; no vector registers.
.option norvc
.data
.balign 4
a: .word 1,2,3,4
b: .word 5,6,7,8
out: .zero 16
guard: .word 0x12345678
.text
.globl _start
_start:
    la t0,a
    la t1,b
    la t2,out
    li t3,4
loop:
    lw t4,0(t0)
    lw t5,0(t1)
    add t6,t4,t5
    sw t6,0(t2)
    addi t0,t0,4
    addi t1,t1,4
    addi t2,t2,4
    addi t3,t3,-1
    bnez t3,loop
inspect_result:
    li a0,0
    .ifndef LAB_PICO2
    li a7,93
    .else
    li a7,2
    .endif
    ecall
