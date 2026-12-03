.option norvc
.data
.balign 8
guard_left: .dword 0x1234
array: .dword 1,2,3,4,5
guard_right: .dword 0x5678
count: .dword 5
.text
.globl _start
_start:
    la t0,array
    la t1,count
    ld t1,0(t1)
    li t6,0
    beqz t1,inspect_result
    addi t1,t1,-1
    slli t1,t1,3
    add t2,t0,t1
loop:
    bgeu t0,t2,inspect_result
before_swap:
    ld t3,0(t0)
    ld t4,0(t2)
    sd t4,0(t0)
    sd t4,0(t2)
after_swap:
    addi t6,t6,1
    addi t0,t0,8
    addi t2,t2,-8
    j loop
inspect_result:
    li a0,0
    li a7,2
    ecall
