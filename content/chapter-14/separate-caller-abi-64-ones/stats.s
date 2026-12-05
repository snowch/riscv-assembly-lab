.option norvc
.text
.globl stats
stats:
    li t2,0
    li t3,0
    li t4,0
    beqz a1,write_result
.ifndef LAB_PICO2
    ld t2,0(a0)
.else
    lw t2,0(a0)
.endif
    mv t3,t2
loop:
.ifndef LAB_PICO2
    ld t0,0(a0)
.else
    lw t0,0(a0)
.endif
    add t4,t4,t0
    bge t0,t2,skip_min
    mv t2,t0
skip_min:
    ble t0,t3,skip_max
    mv t3,t0
skip_max:
    addi a0,a0,8
    addi a1,a1,-1
    bnez a1,loop
write_result:
.ifndef LAB_PICO2
    sd t2,0(a2)
    sd t3,8(a2)
    sd t4,16(a2)
.else
    sw t2,0(a2)
    srai t5,t2,31
    sw t5,4(a2)
    sw t3,8(a2)
    srai t5,t3,31
    sw t5,12(a2)
    sw t4,16(a2)
    srai t5,t4,31
    sw t5,20(a2)
.endif
    ret
