.option norvc
.text
.globl _start
_start:
    li t0,0
    li t1,7
    li t2,2
    bltu t0,t1,below
    beqz t0,is_zero
    j inspect_result
is_zero:
    li t2,0
    j inspect_result
below:
    li t2,1
inspect_result:
    li a0,0
    li a7,2
    ecall
