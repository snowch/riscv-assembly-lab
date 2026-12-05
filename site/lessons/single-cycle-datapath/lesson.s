.option norvc
.data
.balign 8
lesson_data:
    .dword 23,12,19
.text
.globl _start
_start:
    addi t1,x0,7
    addi t2,x0,5
    addi t3,x0,99
    addi t4,x0,88
    addi t5,x0,77
    la t0,lesson_data
    add t3,t1,t2
.ifndef LAB_PICO2
    ld t4,8(t0)
.else
    lw t4,8(t0)
.endif
    beq t3,t4,matched
    addi t5,x0,0
    jal x0,inspect_result
matched:
    addi t5,x0,1
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
