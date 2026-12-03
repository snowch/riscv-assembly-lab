.option norvc
.section .rodata
msg: .ascii "Trip ready\n"
msg_end:
.text
.globl _start
_start:
    jal ra,announce
inspect_result:
    li a0,0
    li a7,2
    ecall
announce:
    li a0,1
    la a1,msg
    li a2,11
    li a7,16
    ecall
    ret
