.option norvc
.equ DELTA,10000
.equ COUNT,3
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
