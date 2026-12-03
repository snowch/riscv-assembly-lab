.option norvc
.data
.balign 8
child_status: .word -1
.text
.globl _start
_start:
    li a7,11
    ecall
    mv s0,a0
    li t0,0x3ff8000000000000
    fmv.d.x f0,t0
    li t0,0x80000000
    fmv.w.x f2,t0
    li t0,1
    csrw frm,t0
    li t0,8
    csrw fflags,t0
parent_before_fork:
    li a7,1
    ecall
    bltz a0,failed
    beqz a0,child_inherited
    mv s1,a0
    la a0,child_status
    li a7,3
    ecall
    bne a0,s1,failed
    la t0,child_status
    lw t0,0(t0)
    bnez t0,failed
parent_resumed:
    li a0,0
    li a7,2
    ecall
child_inherited:
    li a7,11
    ecall
    mv s0,a0
    li t0,0x4004000000000000
    fmv.d.x f0,t0
    li t0,0x3f800000
    fmv.w.x f2,t0
    li t0,3
    csrw frm,t0
    li t0,1
    csrw fflags,t0
child_before_sleep:
    li a0,1
    li a7,13
    ecall
    bltz a0,failed
child_resumed:
    li a0,0
    li a7,2
    ecall
failed:
    li a0,1
    li a7,2
    ecall
