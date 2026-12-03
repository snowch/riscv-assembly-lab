.option norvc
.option arch,+v
.data
.balign 4
a: .word 1,-2,3,2147483647
b: .word 10,20,-30,1
out: .word 0,0,0,0
guard: .word 0x13579bdf
.text
.text
.globl _start
_start:
    la a0,a
    la a1,b
    la a2,out
    li t0,4
    vsetvli t1,t0,e32,m1,ta,ma
    vle32.v v8,(a0)
    vle32.v v9,(a1)
    vadd.vv v10,v8,v9
    vse32.v v10,(a2)
inspect_result:
    li a0,0
    li a7,93
    ecall
