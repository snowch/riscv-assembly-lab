# Complete machine-mode fixture for the bounded technical RAM window.
.option norvc
.equ ACCESS,0
.equ BSS_BYTES,8

.bss
.balign 8
zero_word: .zero BSS_BYTES

.text
.globl _start
_start:
    la t0,trap_handler
    csrw mtvec,t0
    la t0,zero_word
    ld t6,0(t0)

    li s1,0x803ffff8
    li t1,0x1122334455667788
    sd t1,0(s1)
    ld t2,0(s1)
    li t3,0x803ffffc
    .if ACCESS == 2
      addi t3,t3,4
    .endif
bad_access:
    .if ACCESS == 0
      sd zero,0(t3)
    .elseif ACCESS == 1
      ld t5,0(t3)
    .else
      jr t3
    .endif
fell_through:
    j fell_through

.balign 4
trap_handler:
    csrr s2,mcause
    csrr s3,mepc
    csrr s4,mtval
inspect_result:
    j inspect_result
