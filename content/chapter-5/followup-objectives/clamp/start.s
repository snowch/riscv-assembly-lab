.option norvc
.text
.globl _start
_start:
    li a0,-9
    li a1,-5
    li a2,7
    call clamp
    mv s1,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
