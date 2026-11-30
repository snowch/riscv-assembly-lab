.option norvc
.text
.globl _start
_start:
    addi t2,x0,0
    la t0,inspect_result
    jal x0,target
after_jump:
    addi t2,t2,3
    jal x0,inspect_result
target:
    addi t2,x0,7
    jalr x0,0(t0)
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
