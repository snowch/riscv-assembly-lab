.option norvc
.text
.globl _start
_start:
.ifndef LAB_PICO2
    la sp,stack_top
.else
    li a0,0x40070000
    li a1,115200
    call uart_init
    mv s1,a0
    li a0,0
    li a1,2
    call gpio_set_function
    li s0,0
    li s2,0
    li s3,-1
.endif
    li a0,65
    jal ra,putc
    li a0,10
    jal ra,putc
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
    li t0,0x40070000
    li t2,1000000
poll_tx:
    lw t1,0x18(t0)
    andi t1,t1,0x20
    beqz t1,send
    addi t2,t2,-1
    bnez t2,poll_tx
    li s2,1
    ret
send:
    sw a0,0(t0)
    bnez s0,count_write
    mv s3,a0
count_write:
    addi s0,s0,1
    ret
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
