.option norvc
.text
.globl _start
_start:
.ifndef LAB_PICO2
    li t0,0x8000000000000001
.else
    li t0,0x80000001
.endif
    mv t2,t0
    li s0,0
count_loop:
    beqz t2,count_done
    andi t3,t2,1
    add s0,s0,t3
    srli t2,t2,1
    j count_loop
count_done:
.ifndef LAB_PICO2
    li s2,64
.else
    li s2,32
.endif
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
.ifndef LAB_PICO2
    li a7,93
.else
    li a7,2
.endif
    ecall
