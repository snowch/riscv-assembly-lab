# Exact positive tie: value represented by 3ff00000:LOW, plus 2^-53.
# Choose LOW 0 or 1. Software MODE: 0 RNE, 1 RTZ, 2 RDN, 3 RUP, 4 RMM.
.equ LOW,0
.equ MODE,0
.if LOW < 0 || LOW > 1
    .error "Choose LOW 0 or 1 for this midpoint illustration"
.endif
.if MODE < 0 || MODE > 4
    .error "Choose software MODE 0 through 4"
.endif
.text
.globl _start
_start:
    li t0,LOW
    li t1,MODE
    li t2,0x3ff00000       # high encoding word is fixed
    andi t3,t0,1          # RNE increments only an odd lower encoding
    beqz t1,rounded
    li t3,0               # positive RTZ or RDN: lower neighbor
    li t4,3
    bltu t1,t4,rounded
    li t3,1               # positive RUP or RMM tie: upper neighbor
rounded:
    add t4,t0,t3          # rounded low encoding word (no carry here)
inspect_result:
    li a0,0
    li a7,2
    ecall
