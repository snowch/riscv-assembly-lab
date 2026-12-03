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
loop:
      beqz s6,complete
        # TODO: perform an indivisible increment
        nop
      addi s6,s6,-1
      j loop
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
