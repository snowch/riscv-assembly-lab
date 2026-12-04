.option norvc
.text
.globl add_event
add_event:
    addi a0,a0,1
    ret
.globl next_led
next_led:
    xori a0,a0,1
    andi a0,a0,1
    ret
