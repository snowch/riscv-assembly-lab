.option norvc
.equ DELTA,10000
.ifndef LAB_PICO2
.text
.globl _start
_start:
    la sp,stack_top
    li s0,0
    csrci mstatus,8
    csrw mie,zero
    la t0,handler
    csrw mtvec,t0
    li t0,0x0200bff8
    ld t1,0(t0)
    li t2,DELTA
    add t1,t1,t2
    li t0,0x02004000
    sd t1,0(t0)
    li t0,0x80
    csrs mie,t0
    li t0,0x1234
    li t1,0x5678
    li t2,8
    csrs mstatus,t2
wait_irq:
    beqz s0,wait_irq
inspect_result:
    j park
.balign 4
handler:
    addi sp,sp,-32
    sd t0,0(sp)
    sd t1,8(sp)
    sd t2,16(sp)
    sd t3,24(sp)
    csrr s1,mcause
    csrr s2,mepc
    li t3,0x02004000
    li t2,-1
    sd t2,0(t3)
    li s0,1
    ld t0,0(sp)
    ld t1,8(sp)
    ld t2,16(sp)
    ld t3,24(sp)
    addi sp,sp,32
    mret
park:
    wfi
    j park
.else
# Pico uses SDK interrupt entry/return, not a new raw trap vector.
.bss
.balign 4
irq_count: .zero 4
armed: .zero 4
.text
.globl _start
_start:
    li s0,0
    li s1,1
    li s2,0
    li s3,0
    li a0,0
    call hardware_alarm_claim_unused
    bltz a0,inspect_result
    mv s4,a0
    la a1,handler
    call hardware_alarm_set_callback
    li s5,DELTA
    li t0,1000
    bltu s5,t0,cleanup
    li t0,1000000
    bgtu s5,t0,cleanup
    # RV32 ABI: time_us_64 returns low/high in a0/a1.
    call time_us_64
    mv a2,a1
    add a1,a0,s5
    sltu t0,a1,a0
    add a2,a2,t0
    mv a0,s4
    call hardware_alarm_set_target
    bnez a0,cleanup
    li t0,0x1234
    li t1,0x5678
    la s6,armed
    li s7,1
    sw s7,0(s6)
    la s6,irq_count
    li s7,100000000
wait_irq:
    lw s0,0(s6)
    bnez s0,seen
    addi s7,s7,-1
    bnez s7,wait_irq
    j capture
seen:
    li s7,1
    bne s0,s7,capture
    li s1,0
capture:
    mv s2,t0
    mv s3,t1
cleanup:
    mv a0,s4
    call hardware_alarm_cancel
    mv a0,s4
    li a1,0
    call hardware_alarm_set_callback
    mv a0,s4
    call hardware_alarm_unclaim
inspect_result:
    li a0,0
    li a7,2
    ecall
# Callback clobbers its own temporaries. SDK restores interrupted state.
handler:
    la t0,armed
    lw t1,0(t0)
    beqz t1,too_early
    la t0,irq_count
    li t1,1
    sw t1,0(t0)
    ret
too_early:
    la t0,irq_count
    li t1,2
    sw t1,0(t0)
    ret
.endif
