.option norvc
.text
.globl _start
_start:
    addi t0,x0,2
    addi t1,x0,0
    addi t2,x0,99
    addi t3,x0,77
loop:
    bne t0,x0,done
    addi t1,t1,1
    addi t0,t0,-1
    jal x0,done
done:
    jal x0,inspect_result
    addi t1,t1,99
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
