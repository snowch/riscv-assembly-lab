# stats.s
.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.text
.globl stats
stats:
    li t0,0
    li t1,0
    li t2,0
    li t3,0
    beqz a1,done
.ifndef LAB_PICO2
    ld t1,0(a0)
.else
    lw t1,0(a0)
.endif
    mv t2,t1
    li t3,1
loop:
    beqz a1,done
.ifndef LAB_PICO2
    ld t4,0(a0)
.else
    lw t4,0(a0)
.endif
    add t0,t0,t4
    bge t4,t1,not_min
    mv t1,t4
not_min:
    ble t4,t2,not_max
    mv t2,t4
not_max:
    addi a0,a0,8
    addi a1,a1,-1
    j loop
done:
.ifndef LAB_PICO2
    sd t1,0(a2)
    sd t2,8(a2)
    sd t3,16(a2)
.else
    sw t1,0(a2)
    srai t4,t1,31
    sw t4,4(a2)
    sw t2,8(a2)
    srai t4,t2,31
    sw t4,12(a2)
    sw t3,16(a2)
    sw zero,20(a2)
.endif
    mv a0,t0
    ret
