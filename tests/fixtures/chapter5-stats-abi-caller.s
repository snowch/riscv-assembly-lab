# Explicit independent ABI test caller (not learner starter).
.option norvc
.data
.balign 8
array: .dword 7,-3,12,0
guard_left: .dword 0x1234
out1: .dword 0,0,0
out2: .dword 0,0,0
guard_right: .dword 0x5678
initial_sp: .dword 0
sum1: .dword 0
sum2: .dword 0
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
    la a0,array
    li a1,4
    la a2,out1
    call stats
return1:
    la t0,sum1
    sd a0,0(t0)
    la a0,array
    li a1,1
    la a2,out2
    call stats
return2:
    la t0,sum2
    sd a0,0(t0)
inspect_result:
    li a0,0
    li a7,2
    ecall
