.option norvc
.equ DELTA,10000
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
