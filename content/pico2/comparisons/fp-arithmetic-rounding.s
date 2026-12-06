# Software rounding of an exact positive fraction: change numerator 0–100 and denominator 1–10. Divide, compare twice the remainder with denominator, round ties to even. No floating-point flags or CSR.
.option norvc

.text
.globl _start
_start:
    li t0,7
    li t1,2
    divu s0,t0,t1
    remu s1,t0,t1
    slli t2,s1,1
    mv s2,s0
    bltu t2,t1,inspect_result
    bne t2,t1,increment
    andi t3,s0,1
    beqz t3,inspect_result
increment:
    addi s2,s2,1
inspect_result:
    li a0,0
    li a7,2
    ecall
