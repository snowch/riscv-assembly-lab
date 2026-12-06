# Scalar bounded chunk and mask: edit five values. Process two elements per chunk, replace only negative active values with zero, preserve other values and guard. No RVV mask/tail state.
.option norvc
.data
.balign 4
values: .word -3,7,-2,0,9
guard: .word 0x12345678
.text
.globl _start
_start:
    la a0,values
    li a1,5
chunk:
    beqz a1,inspect_result
    li t0,2
    bgeu a1,t0,inner
    mv t0,a1
inner:
    lw t1,0(a0)
    bgez t1,keep
    sw zero,0(a0)
keep:
    addi a0,a0,4
    addi a1,a1,-1
    addi t0,t0,-1
    bnez t0,inner
    j chunk
inspect_result:
    li a0,0
    .ifndef LAB_PICO2
    li a7,93
    .else
    li a7,2
    .endif
    ecall
