# Explicit independent technical support ABI caller (not learner project).
.option norvc
.data
guard_left: .byte 0xcc
buffer: .byte 0x11,0x22,0x33
guard_right: .byte 0xcc
.balign 8
initial_sp: .dword 0
.text
.globl _start
_start:
    la t0,initial_sp
    sd sp,0(t0)
    li s0,90
    li s1,91
    li s2,92
    li s3,93
    li s4,94
    li s5,95
    li s6,96
    li s7,97
    li s8,98
    li s9,99
    li s10,100
    li s11,101
    la a0,buffer
    li a1,0x1a5
    li a2,3
    call memset
return_here:
inspect_result:
    li a0,0
    li a7,2
    ecall
