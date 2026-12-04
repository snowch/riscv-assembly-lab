.option norvc
.data
msg: .ascii "Hi\n"
.text
.globl _start
_start:
    li a0,1
    la a1,msg
    li a2,3
    li a7,16
call_write:
    ecall
after_write:
    mv s0,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
