.option norvc
.option arch,+v
.text
.globl _start
_start:
    li t0,11
    vsetvli t1,t0,e32,m1,ta,ma
    csrr t2,vlenb
    csrr t3,vl
    csrr t4,vtype
inspect_result:
    li a0,0
    li a7,93
    ecall
