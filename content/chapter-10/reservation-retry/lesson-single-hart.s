.option norvc
.data
.balign 8
.ifndef LAB_PICO2
counter: .dword 0
.else
counter: .word 0
.endif
.text
.globl _start
_start:
.ifndef LAB_PICO2
    csrr s0,mhartid
    bnez s0,park
.else
    # SDK starts this lesson on core 0.
    li s0,0
.endif
    la s1,counter
retry:
.ifndef LAB_PICO2
    lr.d.aq t2,(s1)
.else
    lr.w.aq t2,(s1)
.endif
    addi t3,t2,1
.ifndef LAB_PICO2
    sc.d.rl t4,t3,(s1)
.else
    sc.w.rl t4,t3,(s1)
.endif
    bnez t4,retry
.ifndef LAB_PICO2
    ld t5,0(s1)
.else
    lw t5,0(s1)
.endif
inspect_result:
.ifndef LAB_PICO2
    j park
.else
    li a0,0
    li a7,2
    ecall
.endif
park:
    wfi
    j park
