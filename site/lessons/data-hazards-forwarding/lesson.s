.option norvc
.data
.balign 8
value: .dword 7
.text
.globl _start
_start:
    la t0,value
    li t1,5
load_begin:
.ifndef LAB_PICO2
    ld t2,0(t0)
.else
    lw t2,0(t0)
.endif
    add t3,t2,t1
    add t4,t3,t1
inspect_result:
    li a0,0
    li a7,2
    ecall
