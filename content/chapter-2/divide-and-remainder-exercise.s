.option norvc
.text
.globl _start
_start:
    li t0,-7
    li t1,3
    divu t2,t0,t1
    remu t3,t0,t1
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.ifndef LAB_PICO2
    divuw t4,t0,t1
    remuw t5,t0,t1
.else
    divu t4,t0,t1
    remu t5,t0,t1
.endif
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
