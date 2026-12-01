# increment.s
.option norvc
.text
.globl increment
increment:
    addi a0,a0,-1
    ret
