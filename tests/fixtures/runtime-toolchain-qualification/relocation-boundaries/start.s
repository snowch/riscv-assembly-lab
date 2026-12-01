# Technical link-only boundary fixture, not an executable learning activity.
.option norvc
.option norelax
.text
.globl _start
_start:
anchor:
    auipc t0,%pcrel_hi(item)
    addi t0,t0,%pcrel_lo(anchor)
