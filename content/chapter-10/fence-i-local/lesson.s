.option norvc
.option norelax
.ifdef LAB_PICO2
.option arch,+zifencei
.endif
.text
.globl _start
_start:
    jal ra,first
    mv s0,a0
    fence.i
    jal ra,second
    mv s1,a0
inspect_result:
.ifndef LAB_PICO2
    j inspect_result
.else
    li a0,0
    li a7,2
    ecall
.endif
first:
    addi a0,x0,7
    ret
second:
    addi a0,x0,9
    ret
