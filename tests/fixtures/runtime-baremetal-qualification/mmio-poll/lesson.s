.option norvc
.text
.globl _start
_start:
    la sp,stack_top
    li a0,65
    jal ra,putc
    li a0,10
    jal ra,putc
inspect_result:
    j park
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
