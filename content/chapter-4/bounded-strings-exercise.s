.option norvc
.data
source: .byte 72,105,0,81,82,83,84,85
dest: .byte 170,170,170,170,170,170,170,170
guard: .byte 204
.text
.globl _start
_start:
    la t0,source
    la t1,dest
    li t2,8
    li t3,8
    li t4,0
    li t6,1
scan:
    bgeu t4,t2,inspect_result
    add a3,t0,t4
    lbu a4,0(a3)
    beqz a4,found
    addi t4,t4,1
    j scan
found:
    li t6,2
    addi a5,t4,0
    bgtu a5,t3,inspect_result
    li a6,0
copy:
    bgeu a6,a5,success
    add a3,t0,a6
    lbu a4,0(a3)
    add a3,t1,a6
    sb a4,0(a3)
    addi a6,a6,1
    j copy
success:
    li t6,0
inspect_result:
    li a0,0
    li a7,2
    ecall
