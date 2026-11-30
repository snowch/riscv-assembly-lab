.option norvc
.text
.globl _start
_start:
    addi t0, x0, -1
    addi t1, x0, 1
    blt t0, t1, choose_first
    addi t2, t1, 0
    jal x0, done
choose_first:
    addi t2, t0, 0
done:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
