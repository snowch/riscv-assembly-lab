.option norvc
.data
.balign 2
lesson_data:
    .byte 161,178,195,212,229,246
.text
.globl _start
_start:
    la t0,lesson_data
    li t1,0x12345678
inspect_store:
    sh t1,2(t0)
inspect_load:
    lhu t2,2(t0)
inspect_result:
    li a0,0
    li a7,2
    ecall
