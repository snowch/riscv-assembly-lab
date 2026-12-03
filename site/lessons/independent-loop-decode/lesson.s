.option norvc
.text
.globl _start
_start:
    addi t0,x0,3
    addi t1,x0,4
    addi t2,x0,0
loop:
    beq t0,x0,inspect_result
    sub t2,t2,t1
    addi t0,t0,-1
    jal x0,loop
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
