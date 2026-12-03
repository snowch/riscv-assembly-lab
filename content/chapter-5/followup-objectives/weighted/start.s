.option norvc
.text
.globl _start
_start:
    la a0,values
    call weighted
    mv s1,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
.data
.balign 8
values:
    .dword 2
    .dword 3
    .dword 4
