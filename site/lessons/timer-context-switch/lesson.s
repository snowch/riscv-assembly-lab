.option norvc
.ifdef LAB_PICO2
.data
.balign 4
saved: .word 0,0
.endif
.text
.globl _start
_start:
    li s0,17
    li s1,29
.ifdef LAB_PICO2
    # Cooperative save and restore, not xv6 or a timer interrupt.
    la t0,saved
    sw s0,0(t0)
    sw s1,4(t0)
    li s0,99
    li s1,101
    mv s2,s0
    mv s3,s1
    lw s0,0(t0)
    lw s1,4(t0)
.else
    li a7,1
    ecall
    bltz a0,failed
    beqz a0,child
    mv s2,a0
parent_before:
    li a0,0
    li a7,3
    ecall
    mv s3,a0
parent_after:
    j inspect_result
child:
    li s0,99
    li s1,101
    li a0,2
    li a7,13
    ecall
child_after:
    li a0,0
    li a7,2
    ecall
failed:
    li a0,1
    li a7,2
    ecall
.endif
inspect_result:
    li a0,0
    li a7,2
    ecall
