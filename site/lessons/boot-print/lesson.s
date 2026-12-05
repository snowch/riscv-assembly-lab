.option norvc
.section .rodata
msg: .ascii "Hello, UART!\n"
msg_end:
.text
.globl _start
_start:
.ifndef LAB_PICO2
    la sp,stack_top
.else
    # Use the aligned SDK stack.
.endif
    la s0,msg
    la s1,msg_end
next:
    beq s0,s1,inspect_result
    lbu a0,0(s0)
    jal ra,putc
    addi s0,s0,1
    j next
inspect_result:
.ifndef LAB_PICO2
    j park
.else
    li a0,0
    li a7,2
    ecall
.endif
putc:
.ifdef LAB_PICO2
    tail stdio_putchar
.else
    li t0,0x10000000
poll_tx:
    lbu t1,5(t0)
    andi t1,t1,0x20
    beqz t1,poll_tx
    sb a0,0(t0)
    ret
.endif
park:
    wfi
    j park
