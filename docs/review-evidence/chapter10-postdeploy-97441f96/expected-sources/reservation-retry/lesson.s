.option norvc
.equ MODE,1
.equ COUNT,1
.data
.balign 8
counter: .dword 0
ready: .word 0,0
done: .word 0,0
lock: .word 0
.text
.globl _start
_start:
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
    .if MODE == 0
      ld t2,0(s1)
      addi t2,t2,1
      fence rw,w
      sw t6,0(s2)
wait_ready:
      lw t3,0(s4)
      beqz t3,wait_ready
      fence r,rw
      sd t2,0(s1)
    .else
loop:
      beqz s6,complete
      .if MODE == 1
retry:
        lr.d.aq t2,(s1)
        addi t3,t2,1
        sc.d.rl t4,t3,(s1)
        bnez t4,retry
      .else
acquire:
        amoswap.w.aq t3,t6,(s5)
        bnez t3,acquire
        ld t2,0(s1)
        addi t2,t2,1
        sd t2,0(s1)
        amoswap.w.rl zero,zero,(s5)
      .endif
      addi s6,s6,-1
      j loop
    .endif
complete:
    fence rw,w
    sw t6,0(s3)
    bnez s0,park
    la t0,done
wait_done:
    lw t1,4(t0)
    beqz t1,wait_done
    fence r,rw
    ld t2,0(s1)
inspect_result:
    j park
park:
    wfi
    j park
