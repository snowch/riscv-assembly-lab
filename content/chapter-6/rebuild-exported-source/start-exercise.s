# start.s
.option norvc
.text
.globl _start
_start:
    li a0,9
    li a1,4
    call calculate
    mv s1,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
