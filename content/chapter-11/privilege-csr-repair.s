.option norvc
.text
.globl _start
_start:
    li t2,17
arithmetic_here:
    addi t2,x0,23
.ifdef LAB_PICO2
    .option arch,+zicsr
    csrr t3,mhartid
.endif
inspect_result:
    li a0,0
    li a7,2
    ecall
