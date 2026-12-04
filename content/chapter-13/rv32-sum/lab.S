.option norvc
.text
.globl sum32
sum32:
    li t0,0
    beqz a1,done
loop:
    lw t1,0(a0)
    add t0,t0,t1
    addi a0,a0,4
    addi a1,a1,-1
    bnez a1,loop
done:
    mv a0,t0
    ret
