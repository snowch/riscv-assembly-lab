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
    andi t3, t4, 7
inspect_address:
    ld t2, 0(t4)
inspect_result:
    li a0, 0
    li a7, 2
    ecall
