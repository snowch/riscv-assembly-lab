.option norvc
.data
lesson_data:
    .byte 7,250,3
.text
.globl _start
_start:
    la t0,lesson_data
inspect_load:
    lbu t2,1(t0)
inspect_result:
    li a0,0
    li a7,2
    ecall
