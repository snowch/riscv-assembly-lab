.option norvc
.data
.balign 8
anchor:
    .dword 0
.section .lesson_data,"aw",@progbits
.balign 8
lesson_data:
    .zero 64
.text
.globl _start
_start:
    la t3,lesson_data
before_load:
    lbu t2,56(t3)
inspect_result:
    li a0,0
    li a7,2
    ecall
