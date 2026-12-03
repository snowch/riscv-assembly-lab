.option norvc
.option norelax
.option nopic
.data
.balign 8
datum_a:
    .dword 17
datum_b:
    .dword 29
.text
.globl _start
_start:
    li t0,2047
    li t1,2048
    la t2,datum_a
    call add_one
inspect_result:
    addi a0,x0,0
    addi a7,x0,2
    ecall
add_one:
    addi t0,t0,1
    ret
add_two:
    addi t0,t0,2
    ret
