.option norvc
.option arch,+v
.data
.balign 4
out: .word -99,-99,-99,-99,-99,-99,-99,-99
guard: .word 0x13579bdf
.text
.globl _start
_start:
    vsetvli t0,zero,e32,m1,tu,mu
    vmv.v.i v8,7
    vid.v v9
    li t1,2
    li t2,3
    vsetvli t3,t2,e32,m1,tu,mu
    vmsltu.vx v0,v9,t1
    vadd.vi v8,v8,3,v0.t
    vsetvli t4,zero,e32,m1,tu,mu
    la a0,out
    vse32.v v8,(a0)
inspect_result:
    li a0,0
    li a7,93
    ecall
