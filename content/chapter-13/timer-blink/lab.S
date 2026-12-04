.option norvc
.text
.globl next_led
next_led:
    xori a0,a0,1
    andi a0,a0,1
    ret
