.option norvc
.data
.balign 8
first:
    .dword 42
second:
    .dword -7
.text
.globl _start
_start:
    la t0, first
    la t1, second
    sub t4, t1, t0
before_load:
    ld t2, 0(t0)
    ld t3, 0(t1)
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
