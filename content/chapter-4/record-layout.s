.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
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
.ifndef LAB_PICO2
    ld t5,8(t2)
.else
    lw t5,8(t2)
.endif
    addi t5,t5,10
.ifndef LAB_PICO2
    sd t5,8(t2)
.else
    sw t5,8(t2)
.endif
inspect_result:
    li a0,0
    li a7,2
    ecall
