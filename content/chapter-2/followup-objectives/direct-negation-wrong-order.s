.option norvc
.text
.globl _start
_start:
    li t0,9
    sub t2,t0,zero
inspect_result:
    li a0,0
    li a7,2
    ecall
