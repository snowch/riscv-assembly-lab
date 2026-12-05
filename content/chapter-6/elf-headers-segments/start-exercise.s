# start.s
.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.text
.globl _start
_start:
    la t0,input
.ifndef LAB_PICO2
    ld a0,0(t0)
.else
    lw a0,0(t0)
.endif
    call double_value
    mv s1,a0
    la t1,scratch
.ifndef LAB_PICO2
    sd s1,16(t1)
.else
    sw s1,16(t1)
    srai t2,s1,31
    sw t2,20(t1)
.endif
inspect_result:
    li a0,0
    li a7,2
    ecall
.data
.balign 8
input: .dword 21
.bss
.balign 8
scratch: .zero 24
