# Software translation cache: change INVALIDATE 0/1. Fill a cached page number, edit its backing mapping, then compare before and after optional invalidation. No hardware TLB or SFENCE.VMA.
.option norvc
.data
.balign 4
mapping: .word 0xabc
.text
.globl _start
_start:
    li t0,0  # INVALIDATE
    la t1,mapping
    lw s0,0(t1)
    li t2,0xdef
    sw t2,0(t1)
    mv s1,s0
    beqz t0,read_again
    lw s1,0(t1)
read_again:
    lw s2,0(t1)
inspect_result:
    li a0,0
    li a7,2
    ecall
