.option norvc
.text
.globl _start
_start:
    mv s2,sp
    li s0,77
    li a0,7
    li a1,5
    jal ra,combine
    mv s1,a0
    sub s3,sp,s2
inspect_result:
    li a0,0
    li a7,2
    ecall
combine:
    addi sp,sp,-16
    sd ra,8(sp)
    sd s0,0(sp)
    mv t0,a0
    mv a0,a1
    jal ra,double_value
    add a0,a0,t0
    ld s0,0(sp)
    ld ra,8(sp)
    addi sp,sp,16
    ret
double_value:
    slli a0,a0,1
    li t0,99
    li a1,0
    ret
