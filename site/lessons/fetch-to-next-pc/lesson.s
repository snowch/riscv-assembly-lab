.option norvc
.text
.globl _start
_start:
    addi t0,x0,7
    addi t1,x0,5
    addi t2,x0,99
    addi t3,x0,12
    addi t4,x0,77
    add t2,t0,t1
    beq t2,t3,matched
    addi t4,x0,0
    jal x0,inspect_result
matched:
    addi t4,x0,1
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
