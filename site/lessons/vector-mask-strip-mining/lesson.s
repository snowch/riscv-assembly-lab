.option norvc
.option arch,+v
.data
.balign 4
values: .word -3,0,2,-1,5,-8,7,0,-2,9,-10
guard: .word 0x13579bdf
.text
.text
.globl _start
_start:
    la a0,values
    li a1,11
    li t4,10
    beqz a1,inspect_result
loop:
    vsetvli t0,a1,e32,m1,tu,mu
    vle32.v v8,(a0)
    vmslt.vx v0,v8,zero
    vadd.vx v8,v8,t4,v0.t
    vse32.v v8,(a0)
advance:
    slli t1,t0,2
    add a0,a0,t1
    sub a1,a1,t0
    bnez a1,loop
inspect_result:
    li a0,0
    li a7,93
    ecall
