.option norvc
.data
.balign 4
params: .word 24,32,4
.text
.globl _start
_start:
    la t0,params
    lw t1,0(t0)
    lw t2,4(t0)
    lw t3,8(t0)
    li t4,16
    mul t5,t1,t2
    slli t6,t3,4
    add t6,t5,t6
    div t1,t6,t4
    div t2,t5,t4
    add t2,t2,t3
    rem a1,t5,t4
    rem a2,t6,t4
inspect_result:
    li a0,0
    li a7,2
    ecall
