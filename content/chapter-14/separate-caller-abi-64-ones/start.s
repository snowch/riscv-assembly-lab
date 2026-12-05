.option norvc
.data
.balign 8
before: .dword 0x1122334455667788
values:
    .dword 1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1
end_values:
after: .dword 0x7766554433221100
out_before: .dword 0x1122334455667788
out: .dword 0,0,0
out_after: .dword 0x7766554433221100
sp_before: .dword 0
.text
.globl _start
_start:
    li s0,0x10
    li s1,0x11
    li s2,0x12
    li s3,0x13
    li s4,0x14
    li s5,0x15
    li s6,0x16
    li s7,0x17
    li s8,0x18
    li s9,0x19
    li s10,0x1a
    li s11,0x1b
    la t0,sp_before
.ifndef LAB_PICO2
    sd sp,0(t0)
.else
    sw sp,0(t0)
    sw zero,4(t0)
.endif
    la a0,values
    li a1,64
    la a2,out
call_stats:
    jal ra,stats
inspect_result:
    li a0,0
    li a7,2
    ecall
