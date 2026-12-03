.option norvc
.data
.balign 8
counter: .dword 0
ready: .word 0
done: .word 0
.text
.globl _start
_start:
    csrr s0,mhartid
    bnez s0,other_hart
    la s1,counter
    la s2,ready
    la s3,done
    lr.d.aq t2,(s1)
    li t3,1
    fence rw,w
    sw t3,0(s2)
wait_done:
    lw t4,0(s3)
    beqz t4,wait_done
    fence r,rw
    addi t3,t2,1
    sc.d.rl t4,t3,(s1)
    ld t5,0(s1)
inspect_result:
    j park
other_hart:
    li t0,1
    bne s0,t0,park
    la s1,counter
    la s2,ready
    la s3,done
wait_ready:
    lw t4,0(s2)
    beqz t4,wait_ready
    fence r,rw
    li t5,42
    sd t5,0(s1)
    fence rw,w
    li t3,1
    sw t3,0(s3)
park:
    wfi
    j park
