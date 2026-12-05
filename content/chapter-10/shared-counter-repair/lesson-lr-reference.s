.option norvc
.equ MODE,1
.equ COUNT,1
.data
.balign 8
.ifndef LAB_PICO2
counter: .dword 0
.else
counter: .word 0
.endif
ready: .word 0,0
done: .word 0,0
lock: .word 0
.text
.globl _start
_start:
.ifdef LAB_PICO2
    .option arch,+zicsr
    la a0,peer_entry
    call multicore_launch_core1
    j hart_body
peer_entry:
hart_body:
.endif
    csrr s0,mhartid
    li t0,2
    bgeu s0,t0,park
    la s1,counter
    la s2,ready
    la s3,done
    slli t0,s0,2
    add s2,s2,t0
    add s3,s3,t0
    xori t1,s0,1
    slli t1,t1,2
    la s4,ready
    add s4,s4,t1
    la s5,lock
    li s6,COUNT
    li t6,1
.ifdef LAB_PICO2
    li t0,1000
    bgtu s6,t0,board_timeout
.endif
    .if MODE == 0
.ifndef LAB_PICO2
      ld t2,0(s1)
.else
      lw t2,0(s1)
.endif
      addi t2,t2,1
      fence rw,w
      sw t6,0(s2)
.ifdef LAB_PICO2
      li s7,10000000
.endif
wait_ready:
      lw t3,0(s4)
.ifndef LAB_PICO2
      beqz t3,wait_ready
.else
      bnez t3,ready_seen
      addi s7,s7,-1
      bnez s7,wait_ready
      j board_timeout
ready_seen:
.endif
      fence r,rw
.ifndef LAB_PICO2
      sd t2,0(s1)
.else
      sw t2,0(s1)
.endif
    .else
loop:
      beqz s6,complete
      .if MODE == 1
.ifdef LAB_PICO2
        li s7,10000000
.endif
retry:
.ifndef LAB_PICO2
        lr.d.aq t2,(s1)
        addi t3,t2,1
        sc.d.rl t4,t3,(s1)
        bnez t4,retry
.else
        lr.w.aq t2,(s1)
        addi t3,t2,1
        sc.w.rl t4,t3,(s1)
        beqz t4,stored
        addi s7,s7,-1
        bnez s7,retry
        j board_timeout
stored:
.endif
      .else
.ifdef LAB_PICO2
        li s7,10000000
.endif
acquire:
        amoswap.w.aq t3,t6,(s5)
.ifndef LAB_PICO2
        bnez t3,acquire
.else
        beqz t3,lock_taken
        addi s7,s7,-1
        bnez s7,acquire
        j board_timeout
lock_taken:
.endif
.ifndef LAB_PICO2
        ld t2,0(s1)
.else
        lw t2,0(s1)
.endif
        addi t2,t2,1
.ifndef LAB_PICO2
        sd t2,0(s1)
.else
        sw t2,0(s1)
.endif
        amoswap.w.rl zero,zero,(s5)
      .endif
      addi s6,s6,-1
      j loop
    .endif
.ifdef LAB_PICO2
    j complete
board_timeout:
    li t6,2
.endif
complete:
    fence rw,w
    sw t6,0(s3)
    bnez s0,park
    la t0,done
.ifdef LAB_PICO2
    li s7,10000000
.endif
wait_done:
    lw t1,4(t0)
.ifndef LAB_PICO2
    beqz t1,wait_done
    fence r,rw
    ld t2,0(s1)
inspect_result:
    j park
.else
    bnez t1,peer_done
    addi s7,s7,-1
    bnez s7,wait_done
    # Mark the coordinator timed out even if the peer finishes late.
    li t1,2
    sw t1,0(s3)
    fence rw,rw
peer_done:
    fence r,rw
    call multicore_reset_core1
    fence rw,rw
    lw t2,0(s1)
inspect_result:
    li a0,0
    li a7,2
    ecall
.endif
park:
    wfi
    j park
