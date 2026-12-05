.option norvc
.ifndef LAB_PICO2
.option arch,+v
.endif
.data
.balign 4
a: .word 1,2,3,4,5,6,7,8,9,10,11
b: .word 11,10,9,8,7,6,5,4,3,2,1
scalar_out: .zero 44
guard_scalar: .word 0x13579bdf
vector_out: .zero 44
guard_vector: .word 0x2468ace0
.text
.globl _start
_start:
    la a0,a
    la a1,b
    la a2,scalar_out
    li a3,11
    beqz a3,vector_begin
scalar_loop:
    lw t0,0(a0)
    lw t1,0(a1)
.ifndef LAB_PICO2
    addw t2,t0,t1
.else
    add t2,t0,t1
.endif
    sw t2,0(a2)
    addi a0,a0,4
    addi a1,a1,4
    addi a2,a2,4
    addi a3,a3,-1
    bnez a3,scalar_loop
vector_begin:
.ifndef LAB_PICO2
    la a0,a
    la a1,b
    la a2,vector_out
    li a3,11
    beqz a3,inspect_result
vector_loop:
    vsetvli t0,a3,e32,m1,ta,ma
    vle32.v v8,(a0)
    vle32.v v9,(a1)
    vadd.vv v10,v8,v9
    vse32.v v10,(a2)
    slli t1,t0,2
    add a0,a0,t1
    add a1,a1,t1
    add a2,a2,t1
    sub a3,a3,t0
    bnez a3,vector_loop
.endif
inspect_result:
    li a0,0
.ifndef LAB_PICO2
    li a7,93
.else
    li a7,2
.endif
    ecall
