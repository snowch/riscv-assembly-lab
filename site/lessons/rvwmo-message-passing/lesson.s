.option norvc
.equ MESSAGE,42
.data
.balign 8
payload: .word 0
flag: .word 0
.balign 8
received: .dword 0
.balign 8
done: .word 0,0
.text
.globl _start
_start:
.ifdef LAB_PICO2
    .option arch,+zicsr
    # Board startup gives core 1 its own SDK stack.
    la a0,peer_entry
    call multicore_launch_core1
    j hart_body
peer_entry:
.endif
hart_body:
    csrr s0,mhartid
    la s1,payload
    la s2,flag
    la s3,received
    la s4,done
    bnez s0,consumer
producer:
    li t0,MESSAGE
    sw t0,0(s1)
    fence rw,w
    li t0,1
    sw t0,0(s2)
    sw t0,0(s4)
    li t3,10000000
wait_done:
    lw t0,4(s4)
    bnez t0,peer_finished
    addi t3,t3,-1
    bnez t3,wait_done
    li t0,2
    sw t0,0(s4)
peer_finished:
    fence r,rw
.ifdef LAB_PICO2
    call multicore_reset_core1
    fence rw,rw
    lw t2,0(s3)
.else
    ld t2,0(s3)
.endif
inspect_result:
.ifdef LAB_PICO2
    li a0,0
    li a7,2
    ecall
.else
    j park
.endif
consumer:
    li t3,10000000
wait_flag:
    lw t0,0(s2)
    bnez t0,flag_seen
    addi t3,t3,-1
    bnez t3,wait_flag
    li t0,2
    j consumer_done
flag_seen:
    fence r,rw
    lw t2,0(s1)
.ifdef LAB_PICO2
    sw t2,0(s3)
.else
    sd t2,0(s3)
.endif
    li t0,1
consumer_done:
    fence rw,w
    sw t0,4(s4)
park:
    wfi
    j park
