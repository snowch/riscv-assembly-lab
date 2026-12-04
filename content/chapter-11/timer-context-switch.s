.option norvc
.text
.globl _start
_start:
    li s0,17
    li s1,29
    li a7,1
    ecall
    bltz a0,failed
    beqz a0,child
    mv s2,a0
parent_before:
    li a0,0
    li a7,3
    ecall
    mv s3,a0
parent_after:
    j inspect_result
child:
    li s0,99
    li s1,101
    li a0,2
    li a7,13
    ecall
child_after:
    li a0,0
    li a7,2
    ecall
failed:
    li a0,1
    li a7,2
    ecall
inspect_result:
    li a0,0
    li a7,2
    ecall
