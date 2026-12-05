.option norvc
# The Pico 2 build sets LAB_PICO2; .ifndef selects RV64.
.text
.globl _start
_start:
    li t0,-2
    li t1,3
    mul t2,t0,t1
    mulh t3,t0,t1
    mulhu t4,t0,t1
    mulhsu t5,t0,t1
.ifndef LAB_PICO2
    mulw t6,t0,t1
.endif
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
