# add.s
.option norvc
.text
.globl add_pair
add_pair:
    sub a0,a0,a1
    ret
