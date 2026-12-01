.option norvc
.text
.globl _start
_start:
.option norvc
    addi t0,x0,32
.option norvc
    addi t0,t0,5
.option rvc
    c.addi t0,-2
.option norvc
inspect_result:
    li a0,0
    li a7,2
    ecall
