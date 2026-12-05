.option norvc
.data
.balign 8
bytes:
    .byte 1,2,3,4,5,6,7,8
    .byte 9,10,11,12,13,14,15,16
    .byte 17,18,19,20,21,22,23,24
.text
.globl _start
_start:
    la t0, bytes
    li t1, 8
    add t4, t0, t1
    li t2, -1
.ifndef LAB_PICO2
    andi t3, t4, 7
inspect_address:
    ld t2, 0(t4)
.else
    andi t3, t4, 3
    li t6,0
    li t5,20
    bltu t5,t1,inspect_result
    bnez t3,inspect_result
inspect_address:
    lw t2, 0(t4)
    li t6,1
.endif
inspect_result:
    li a0, 0
    li a7, 2
    ecall
