.option norvc
.text
.globl _start
_start:
    li t0,100
    # Write your algorithm here.
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
