.option norvc
.text
.globl _start
_start:
    li a0,4
    li a1,3
    call counted_total
    mv s1,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
