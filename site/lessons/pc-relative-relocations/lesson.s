# start.s
.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.option norelax
.text
.globl _start
_start:
anchor:
    auipc t0,%pcrel_hi(item)
    addi t0,t0,%pcrel_lo(anchor)
.ifndef LAB_PICO2
    ld s1,0(t0)
.else
    lw s1,0(t0)
.endif
inspect_result:
    li a0,0
    li a7,2
    ecall
