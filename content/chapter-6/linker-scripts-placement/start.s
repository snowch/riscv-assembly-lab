# start.s
.option norvc
.option norelax
.text
.globl _start
_start:
    la t0,value
    ld s1,0(t0)
    la t1,buffer
before_store:
    sd s1,0(t1)
inspect_result:
    li a0,0
    li a7,2
    ecall
.data
.balign 8
value: .dword 19
.bss
.balign 8
buffer: .zero 16
