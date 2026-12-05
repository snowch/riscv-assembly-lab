.option norvc
.data
.balign 8
before: .dword 0x1122334455667788
values: .dword 1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1
end_values:
after: .dword 0x7766554433221100
out_before: .dword 0x1122334455667788
out: .dword 0,0,0
out_after: .dword 0x7766554433221100
.text
.globl _start
_start:
.ifndef LAB_PICO2
    la sp,stack_top
.else
    # Use the SDK-provided stack.
.endif
    la a0,values
    la t0,end_values
    sub t0,t0,a0
    srli a1,t0,3
    la a2,out
    jal ra,stats
    la t0,out
.ifndef LAB_PICO2
    ld s0,0(t0)
    ld s1,8(t0)
    ld s2,16(t0)
.else
    lw s0,0(t0)
    lw s1,8(t0)
    lw s2,16(t0)
.endif
    li a0,48
    jal ra,putc
    li a0,10
    jal ra,putc
inspect_result:
.ifndef LAB_PICO2
    j park
.else
    li a0,0
    li a7,2
    ecall
.endif
.globl stats
stats:
    li t2,0
    li t3,0
    li t4,0
    beqz a1,write_result
.ifndef LAB_PICO2
    ld t2,0(a0)
.else
    lw t2,0(a0)
.endif
    mv t3,t2
loop:
.ifndef LAB_PICO2
    ld t0,0(a0)
.else
    lw t0,0(a0)
.endif
    add t4,t4,t0
    bge t0,t2,skip_min
    mv t2,t0
skip_min:
    ble t0,t3,skip_max
    mv t3,t0
skip_max:
    addi a0,a0,8
    addi a1,a1,-1
    bnez a1,loop
write_result:
.ifndef LAB_PICO2
    sd t2,0(a2)
    sd t3,8(a2)
    sd t4,16(a2)
.else
    sw t2,0(a2)
    srai t5,t2,31
    sw t5,4(a2)
    sw t3,8(a2)
    srai t5,t3,31
    sw t5,12(a2)
    sw t4,16(a2)
    srai t5,t4,31
    sw t5,20(a2)
.endif
    ret
putc:
.ifdef LAB_PICO2
    tail stdio_putchar
.else
    li t0,0x10000000
poll_tx:
    lbu t1,5(t0)
    andi t1,t1,0x20
    beqz t1,poll_tx
    sb a0,0(t0)
    ret
.endif
park:
    wfi
    j park
