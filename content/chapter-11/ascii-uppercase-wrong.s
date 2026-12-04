.option norvc
.data
input: .ascii "aZ09!\n"
end_input:
.balign 8
output: .space 32
.text
.globl _start
_start:
    la t0,input
    la t1,output
    la t2,end_input
    sub t2,t2,t0
    li t3,0
    li t4,32
    bgtu t2,t4,invalid
loop:
    beq t3,t2,write_result
    add t4,t0,t3
    lbu t5,0(t4)
    li t6,97
    bltu t5,t6,copy
    li t6,123
    bgtu t5,t6,copy
    addi t5,t5,-32
copy:
    add t4,t1,t3
    sb t5,0(t4)
    addi t3,t3,1
    j loop
write_result:
    li a0,1
    mv a1,t1
    mv a2,t2
    li a7,16
    ecall
    mv s0,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
invalid:
    li a0,1
    li a7,2
    ecall
