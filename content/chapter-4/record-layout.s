.option norvc
.data
.balign 8
records:
    .byte 1
    .zero 3
    .word -7
    .dword 100
    .byte 2
    .zero 3
    .word 42
    .dword 200
    .byte 3
    .zero 3
    .word -1
    .dword 300
.text
.globl _start
_start:
    la t0,records
    li t1,1
    slli t2,t1,4
    add t2,t0,t2
    lbu t3,0(t2)
    lw t4,4(t2)
    ld t5,8(t2)
    addi t5,t5,10
    sd t5,8(t2)
inspect_result:
    li a0,0
    li a7,2
    ecall
