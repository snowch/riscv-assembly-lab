.option norvc
.data
.balign 8
values: .dword -2,5,-3,4
.text
.globl _start
_start:
    la t0,values
    li t1,4
    li t2,0
loop:
    ld t3,0(t0)
    add t2,t2,t3
    addi t0,t0,8
    addi t1,t1,-1
    bnez t1,loop
inspect_result:
    li a0,0
    li a7,2
    ecall
