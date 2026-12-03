.option norvc
.data
.balign 8
marker: .dword 0x123456789abcdef0
.bss
.balign 8
scratch: .skip 8
.text
.globl _start
_start:
    la sp,stack_top
    la t0,marker
    la t1,scratch
    ld t2,0(t0)
    sd t2,0(t1)
    ld t3,0(t1)
inspect_result:
    j inspect_result
