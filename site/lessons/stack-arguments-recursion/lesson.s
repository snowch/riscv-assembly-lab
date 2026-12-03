.option norvc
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
    sd t0,0(sp)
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
    ld t0,0(sp)
    add a0,a0,t0
    jalr x0,0(ra)
factorial:
    beqz a0,base
    addi sp,sp,-16
    sd ra,8(sp)
    sd a0,0(sp)
    addi a0,a0,-1
    jal ra,factorial
    ld t0,0(sp)
    mul a0,a0,t0
    ld ra,8(sp)
    addi sp,sp,16
    jalr x0,0(ra)
base:
    li a0,1
    jalr x0,0(ra)
