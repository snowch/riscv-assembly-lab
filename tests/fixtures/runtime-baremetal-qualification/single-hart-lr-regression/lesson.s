.option norvc
.data
.balign 8
counter: .dword 0
.text
.globl _start
_start:
    csrr s0,mhartid
    bnez s0,park
    la s1,counter
retry:
    lr.d.aq t2,(s1)
    addi t3,t2,1
    sc.d.rl t4,t3,(s1)
    bnez t4,retry
    ld t5,0(s1)
inspect_result:
    j park
park:
    wfi
    j park
