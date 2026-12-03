# start.s
.option norvc
.option norelax
.text
.globl _start
_start:
anchor:
    auipc t0,%pcrel_hi(item)
    addi t0,t0,%pcrel_lo(anchor)
    ld s1,0(t0)
inspect_result:
    li a0,0
    li a7,2
    ecall
