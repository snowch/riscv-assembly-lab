# double.s
.option norvc
.text
.globl triple_value
triple_value:
    add t0,a0,a0
    add a0,t0,a0
    ret
