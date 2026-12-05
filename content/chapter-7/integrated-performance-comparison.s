.option norvc
.data
.balign 32
array: .dword 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16
.text
.globl _start
_start:
    la t0,array
    li t1,4
    li t4,8
    li t2,0
loop:
.ifndef LAB_PICO2
    ld t3,0(t0)
.else
    lw t3,0(t0)
.endif
    sub t2,t2,t3
    add t0,t0,t4
    addi t1,t1,-1
    bnez t1,loop
inspect_result:
    li a0,0
    li a7,2
    ecall
