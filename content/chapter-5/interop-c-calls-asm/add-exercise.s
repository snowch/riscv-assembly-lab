# add.s
.option norvc
.text
.globl asm_add
asm_add:
    sub a0,a0,a1
    ret
