# Complete technical-only MTIP level test. No hidden reporter or interrupt handler.
# Read actual mip/mie/mstatus and MMIO using ordinary explicit instructions.
.option norvc
.text
.globl _start
_start:
    csrci mstatus,8
    csrw mie,zero
    li t0,0x0200bff8
    li t1,0x02004000
    # Compare zero is already expired; pending does not imply delivery.
    sd zero,0(t1)
wait_zero_pending:
    csrr s0,mip
    andi t2,s0,0x80
    beqz t2,wait_zero_pending
zero_pending:
    # RV64 atomic-width future compare; sample the readback and current time.
    ld t3,0(t0)
    li t4,1000000
    add t4,t4,t3
    sd t4,0(t1)
wait_future_clear:
    csrr s1,mip
    andi t2,s1,0x80
    bnez t2,wait_future_clear
future_clear:
    ld a4,0(t1)
    ld a5,0(t0)
    # Compare set to sampled mtime. Time may advance before the actual store.
    ld s11,0(t0)
    sd s11,0(t1)
wait_sampled_equal_pending:
    csrr s2,mip
    andi t2,s2,0x80
    beqz t2,wait_sampled_equal_pending
sampled_equal_pending:
    # Individual timer enable with global MIE still OFF.
    li t2,0x80
    csrs mie,t2
    csrr s3,mip
    csrr a2,mstatus
    csrr a3,mie
    # Split-access future compare: safe high all ones, low word, final high.
    ld t3,0(t0)
    li t4,1000000
    add s7,t4,t3
    li t4,-1
    sw t4,4(t1)
wait_high_clear:
    csrr s10,mip
    andi t2,s10,0x80
    bnez t2,wait_high_clear
    ld a6,0(t1)
    sw s7,0(t1)
    srli t4,s7,32
    sw t4,4(t1)
wait_split_clear:
    csrr s4,mip
    andi t2,s4,0x80
    bnez t2,wait_split_clear
split_clear:
    ld s9,0(t1)
wait_expiry:
    csrr s5,mip
    andi t2,s5,0x80
    beqz t2,wait_expiry
reassert_pending:
    ld s8,0(t0)
    li t4,-1
    sd t4,0(t1)
wait_disarm_clear:
    csrr s6,mip
    andi t2,s6,0x80
    bnez t2,wait_disarm_clear
inspect_result:
    j park
park:
    wfi
    j park
