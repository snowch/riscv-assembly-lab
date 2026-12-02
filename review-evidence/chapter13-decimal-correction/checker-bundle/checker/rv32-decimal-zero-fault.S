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

.globl u32_decimal
u32_decimal:
    mv t0,a0
    addi t1,a1,10
    sb zero,0(t1)
    li t2,10
    beqz t0,decimal_finish
decimal_loop:
    remu t3,t0,t2
    divu t0,t0,t2
    addi t3,t3,48
    addi t1,t1,-1
    sb t3,0(t1)
    bnez t0,decimal_loop
decimal_finish:
    mv a0,t1
    ret
