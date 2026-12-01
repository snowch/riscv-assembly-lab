.option norvc
.text
.globl stable_press
stable_press:
    addi sp,sp,-16
    sw ra,12(sp)
    sw s0,8(sp)
    sw s1,4(sp)
    mv s0,a0
    call board_pressed
    mv s1,a0
    li a0,20
    call board_delay
    call board_pressed
    bne a0,s1,no_event
    lw t0,0(s0)
    sw s1,0(s0)
    beqz s1,no_event
    bnez t0,no_event
    li a0,1
    j finish
no_event:
    li a0,0
finish:
    lw s1,4(sp)
    lw s0,8(sp)
    lw ra,12(sp)
    addi sp,sp,16
    ret
