.option norvc
.data
msg: .ascii "Hi\n"
.text
.globl _start
_start:
    li a0,1
    la a1,msg
    li a2,3
    li a7,16
call_write:
    ecall
after_write:
    mv s0,a0
.ifdef LAB_PICO2
    li s1,0
    li s2,1
    li a0,0
    call hardware_alarm_claim_unused
    bltz a0,inspect_result
    mv s4,a0
    la a1,handler
    call hardware_alarm_set_callback
    li s5,10000
    # RV32 ABI: time_us_64 returns low/high in a0/a1.
    call time_us_64
    mv a2,a1
    add a1,a0,s5
    sltu t0,a1,a0
    add a2,a2,t0
    mv a0,s4
    call hardware_alarm_set_target
    bnez a0,cleanup
    la s6,irq_count
    li s7,100000000
wait_irq:
    lw s1,0(s6)
    bnez s1,seen
    addi s7,s7,-1
    bnez s7,wait_irq
    j cleanup
seen:
    li s2,0
cleanup:
    mv a0,s4
    call hardware_alarm_cancel
    mv a0,s4
    li a1,0
    call hardware_alarm_set_callback
    mv a0,s4
    call hardware_alarm_unclaim
.endif
inspect_result:
    li a0,0
    li a7,2
    ecall
.ifdef LAB_PICO2
handler:
    la t0,irq_count
    lw t1,0(t0)
    addi t1,t1,1
    sw t1,0(t0)
    ret
.bss
.balign 4
irq_count: .zero 4
.endif
