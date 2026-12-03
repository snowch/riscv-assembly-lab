.option norvc
.text
.globl _start
_start:
    li s2,0xffffffffffffffff
    li s3,1
    mv a0,s2
    mv a1,s3
    call sat_add
    mv s1,a0
    mv a0,s2
    call sat_inc
    mv s4,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
