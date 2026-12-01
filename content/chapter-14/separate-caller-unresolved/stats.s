.option norvc
.text
.globl stats_missing
stats_missing:
    li t2,0
    li t3,0
    li t4,0
    beqz a1,write_result
    ld t2,0(a0)
    mv t3,t2
loop:
    ld t0,0(a0)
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
    sd t2,0(a2)
    sd t3,8(a2)
    sd t4,16(a2)
    ret
