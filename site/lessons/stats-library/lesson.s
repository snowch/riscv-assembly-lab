# start.s
.option norvc
.data
.balign 8
array: .dword 7,-3,12,0
guard_left: .dword 0x1234
out1: .dword 0,0,0
out2: .dword 0,0,0
guard_right: .dword 0x5678
.text
.globl _start
_start:
    mv s0,sp
    li s1,99
    la a0,array
    li a1,4
    la a2,out1
    call stats
return1:
    mv s2,a0
    la a0,array
    li a1,1
    la a2,out2
    call stats
return2:
    mv s3,a0
    sub s4,sp,s0
inspect_result:
    li a0,0
    li a7,2
    ecall
