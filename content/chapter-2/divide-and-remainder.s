.option norvc
.text
.globl _start
_start:
    li t0,-7
    li t1,3
    div t2,t0,t1
    rem t3,t0,t1
    divu t4,t0,t1
    remu t5,t0,t1
# The Pico 2 build sets LAB_PICO2; .ifndef selects RV64.
.ifndef LAB_PICO2
    divw t6,t0,t1
    remw a1,t0,t1
    divuw a2,t0,t1
    remuw a3,t0,t1
.endif
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
