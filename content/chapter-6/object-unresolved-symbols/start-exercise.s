# start.s
.option norvc
.text
.globl _start
_start:
    la t0,input
    ld a0,0(t0)
    call multiply_value
    mv s1,a0
    la t1,scratch
    sd s1,0(t1)
inspect_result:
    li a0,0
    li a7,2
    ecall
.data
.balign 8
input: .dword 21
.bss
.balign 8
scratch: .zero 8
