.option norvc
.option norelax
.text
.globl _start
_start:
    csrr t0,mhartid
    bnez t0,park
    jal ra,target
    mv s0,a0
    la t1,target
    li t2,0x00900513
    sw t2,0(t1)
    fence.i
    jal ra,target
    mv s1,a0
inspect_result:
    j park
target:
    addi a0,x0,7
    ret
park:
    wfi
    j park
