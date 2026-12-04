.option norvc
.text
.globl pulse
pulse:
    addi sp,sp,-16
    sw ra,12(sp)
    sw s0,8(sp)
    mv s0,a0
    li a0,1
    slli a0,a0,25
    mv a1,a0
    call board_write_mask
    mv a0,s0
    call board_delay
    li a0,1
    slli a0,a0,25
    li a1,0
    call board_write_mask
    lw s0,8(sp)
    lw ra,12(sp)
    addi sp,sp,16
    ret
