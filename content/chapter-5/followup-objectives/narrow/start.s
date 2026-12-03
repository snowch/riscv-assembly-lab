.option norvc
.text
.globl _start
_start:
    li a0,256
    call narrow
    mv s1,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
