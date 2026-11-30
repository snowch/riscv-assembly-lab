.option norvc
.text
.globl _start
_start:
    li t0,100
    addi t1,t0,0
    addi t2,x0,0
    addi t3,x0,10
    beq t1,x0,inspect_result
count_digits:
    divu t1,t1,t3
    addi t2,t2,1
    bne t1,x0,count_digits
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
