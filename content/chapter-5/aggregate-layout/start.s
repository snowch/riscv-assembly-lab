# start.s
.option norvc
.data
.balign 8
.globl record
record:
    .byte 7
    .zero 3
    .word -12
    .ifndef LAB_PICO2
    .dword 100
    .else
    .word 100
    .endif
.text
.globl _start
_start:
    la a0,record
    call record_score
    mv s1,a0
    call record_layout
    mv s2,a0
    li a0,3
    li a1,9
    call pair_shift
    mv s3,a0
    mv s4,a1
inspect_result:
    li a0,0
    li a7,2
    ecall
