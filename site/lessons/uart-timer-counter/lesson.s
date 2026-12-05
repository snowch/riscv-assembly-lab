.option norvc
.equ DELTA,10000
.equ COUNT,3
.ifndef LAB_PICO2
.text
.globl _start
_start:
    la sp,stack_top
    csrci mstatus,8
    csrw mie,zero
    li s0,0
    li s1,0
    li s2,COUNT
    la t0,handler
    csrw mtvec,t0
    beqz s2,inspect_result
    li t0,0x0200bff8
    ld t1,0(t0)
    li t2,DELTA
    add t1,t1,t2
    li t0,0x02004000
    sd t1,0(t0)
    li t0,0x80
    csrs mie,t0
    csrsi mstatus,8
main:
    beq s1,s2,inspect_result
    beq s1,s0,main
    addi s1,s1,1
    addi a0,s1,48
    jal ra,putc
    li a0,10
    jal ra,putc
    j main
inspect_result:
    csrci mstatus,8
    j park
.balign 4
handler:
    addi sp,sp,-32
    sd t0,0(sp)
    sd t1,8(sp)
    sd t2,16(sp)
    sd t3,24(sp)
    addi s0,s0,1
    li t3,0x02004000
    bgeu s0,s2,disarm
    li t0,0x0200bff8
    ld t1,0(t0)
    li t2,DELTA
    add t1,t1,t2
    j set_compare
disarm:
    li t1,-1
set_compare:
    sd t1,0(t3)
    ld t0,0(sp)
    ld t1,8(sp)
    ld t2,16(sp)
    ld t3,24(sp)
    addi sp,sp,32
    mret
putc:
    li t0,0x10000000
poll_tx:
    lbu t1,5(t0)
    andi t1,t1,0x20
    beqz t1,poll_tx
    sb a0,0(t0)
    ret
park:
    wfi
    j park
.else
# Pico schedules bounded SDK hardware alarm callbacks; foreground prints.
.bss
.balign 4
irq_count: .zero 4
.text
.globl _start
_start:
    li s0,0
    li s1,0
    li s2,COUNT
    li s3,0
    beqz s2,inspect_result
    li s3,1
    li t0,9
    bgtu s2,t0,inspect_result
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
    la s6,irq_count
next_alarm:
    # RV32 ABI: time_us_64 returns low/high in a0/a1.
    call time_us_64
    mv a2,a1
    add a1,a0,s5
    sltu t0,a1,a0
    add a2,a2,t0
    mv a0,s4
    call hardware_alarm_set_target
    bnez a0,cleanup
    li s7,100000000
wait_irq:
    lw s0,0(s6)
    bgtu s0,s1,seen
    addi s7,s7,-1
    bnez s7,wait_irq
    j cleanup
seen:
    addi s1,s1,1
    addi a0,s1,48
    call stdio_putchar
    li a0,10
    call stdio_putchar
    bltu s1,s2,next_alarm
    li s3,0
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
handler:
    la t0,irq_count
    lw t1,0(t0)
    addi t1,t1,1
    sw t1,0(t0)
    ret
.endif
