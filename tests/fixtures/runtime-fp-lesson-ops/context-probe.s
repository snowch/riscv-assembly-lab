# Technical-only actual pinned guest context probe; not approved learner source.
.option norvc
.data
.balign 4
child_status: .word -1
.text
.globl _start
_start:
    li t0,0x3ff8000000000000
    fmv.d.x fs0,t0
    li t0,1
    csrw frm,t0
    li t0,8
    csrw fflags,t0
    fmv.x.d t1,fs0
    csrr t2,frm
    csrr t3,fflags
parent_before_fork:
    li a7,1
    ecall
    bltz a0,failed
    beqz a0,child
parent_wait:
    la a0,child_status
    li a7,3
    ecall
    bltz a0,failed
    fmv.x.d t1,fs0
    csrr t2,frm
    csrr t3,fflags
parent_resumed:
    li a0,0
    li a7,2
    ecall
child:
    li t0,0x4004000000000000
    fmv.d.x fs0,t0
    li t0,3
    csrw frm,t0
    li t0,1
    csrw fflags,t0
    fmv.x.d t1,fs0
    csrr t2,frm
    csrr t3,fflags
child_checkpoint:
    li a0,1
    li a7,13
    ecall
    fmv.x.d t1,fs0
    csrr t2,frm
    csrr t3,fflags
child_resumed:
    li a0,0
    li a7,2
    ecall
failed:
    li a0,1
    li a7,2
    ecall
