.option norvc
.text
.globl _start
_start:
    addi t0,x0,99
    addi t1,x0,77
    addi t2,x0,55
    addi t3,x0,33
    lui t0,0x12345
    auipc t1,0x1
    lui t2,0x80000
    auipc t3,0xfffff
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
