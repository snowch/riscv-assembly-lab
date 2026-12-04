# start.s
.option norvc
.text
.globl _start
_start:
    li a0,7
    li a1,5
    call c_calculate
    mv s1,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
