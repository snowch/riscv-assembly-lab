# start.s
.option norvc
.option norelax
.text
.globl _start
_start:
    la t0,value
    .ifndef LAB_PICO2
    ld s1,0(t0)
    .else
    lw s1,0(t0)
    lw t2,4(t0)
    .endif
    la t1,buffer
before_store:
    .ifndef LAB_PICO2
    sd s1,0(t1)
    .else
    sw s1,0(t1)
    sw t2,4(t1)
    .endif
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
