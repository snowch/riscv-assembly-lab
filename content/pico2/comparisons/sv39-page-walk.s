# Software address-field calculation for the fixed 0x41234 page. Change low 12-bit offset (0–4095). Report indices and illustrated page offset/address, never dereference a model address.
.option norvc

.data
.balign 4
leaf: .word 0xabc
.text
.globl _start
_start:
    li t0,0x41234567
    srli t1,t0,30
    andi s0,t1,511
    srli t1,t0,21
    andi s1,t1,511
    srli t1,t0,12
    andi s2,t1,511
    li t2,0xfff
    and t3,t0,t2
    li s3,0  # no entry for another page
    li t4,1
    bne s0,t4,inspect_result
    li t4,9
    bne s1,t4,inspect_result
    li t4,52
    bne s2,t4,inspect_result
    la t4,leaf
    lw t4,0(t4)
    slli t4,t4,12
    or s3,t4,t3
inspect_result:
    li a0,0
    li a7,2
    ecall
