# Actual xv6 user program. Explicitly alternate compressed and full encodings.
.option norvc
.text
.globl _start
_start:
.option rvc
first_short:
    c.li t0, 7
.option norvc
full_add:
    addi t0, t0, 5
.option rvc
second_short:
    c.addi t0, -2
.option norvc
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
