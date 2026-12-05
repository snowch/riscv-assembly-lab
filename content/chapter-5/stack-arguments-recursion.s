.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.text
.globl _start
_start:
    mv s0,sp
    li a0,7
    li a1,2
    li a2,3
    li a3,4
    li a4,5
    li a5,6
    li a6,7
    li a7,8
    addi sp,sp,-16
    li t0,9
.ifndef LAB_PICO2
    sd t0,0(sp)
.else
    sw t0,0(sp)
.endif
    jal ra,ninth_plus_first
    addi sp,sp,16
    mv s1,a0
    li a0,5
    jal ra,factorial
    mv s2,a0
    sub s3,sp,s0
inspect_result:
    li a0,0
    li a7,2
    ecall
ninth_plus_first:
.ifndef LAB_PICO2
    ld t0,0(sp)
.else
    lw t0,0(sp)
.endif
    add a0,a0,t0
    jalr x0,0(ra)
factorial:
    beqz a0,base
    addi sp,sp,-16
.ifndef LAB_PICO2
    sd ra,8(sp)
.else
    sw ra,8(sp)
.endif
.ifndef LAB_PICO2
    sd a0,0(sp)
.else
    sw a0,0(sp)
.endif
    addi a0,a0,-1
    jal ra,factorial
.ifndef LAB_PICO2
    ld t0,0(sp)
.else
    lw t0,0(sp)
.endif
    mul a0,a0,t0
.ifndef LAB_PICO2
    ld ra,8(sp)
.else
    lw ra,8(sp)
.endif
    addi sp,sp,16
    jalr x0,0(ra)
base:
    li a0,1
    jalr x0,0(ra)
