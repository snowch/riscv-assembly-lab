.option norvc
.option norelax
.text
.globl _start
_start:
    jal ra,first
    mv s0,a0
    fence.i
    jal ra,second
    mv s1,a0
inspect_result:
    j inspect_result
first:
    addi a0,x0,7
    ret
second:
    addi a0,x0,9
    ret
