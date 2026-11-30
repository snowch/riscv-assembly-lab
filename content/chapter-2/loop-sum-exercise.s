.option norvc
.text
.globl _start
_start:
    addi t0, x0, 3
    addi t1, x0, 1
    addi t2, x0, 0
loop:
    bge t0, t1, done
    add t2, t2, t1
    addi t1, t1, 1
    jal x0, loop
done:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
