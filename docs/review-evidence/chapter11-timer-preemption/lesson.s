.option norvc
.text
.globl _start
_start:
    li s4,1048576
    li a7,1
    ecall
    bltz a0,failed
    beqz a0,child
    mv s2,a0
    li s5,3
    li s6,0
    j setup
child:
    li s5,7
    li s6,1
setup:
    li s0,0
    li s1,0
work_loop:
    addi s0,s0,1
    add s1,s1,s5
    bltu s0,s4,work_loop
work_done:
    bnez s6,child_exit
    li a0,0
    li a7,3
    ecall
    mv s3,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
child_exit:
    li a0,0
    li a7,2
    ecall
failed:
    li a0,1
    li a7,2
    ecall
