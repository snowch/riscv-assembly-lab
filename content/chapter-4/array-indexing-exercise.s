.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.data
.balign 8
array: .dword 7,-3,12,0,5
count: .dword 5
.text
.globl _start
_start:
    la t0,array
    la t1,count
.ifndef LAB_PICO2
    ld t1,0(t1)
.else
    lw t1,0(t1)
.endif
    li t2,0
    li t4,0
    li t5,0
    li t6,0
loop:
    bgeu t2,t1,inspect_result
    slli a3,t2,3
    add a3,t0,a3
.ifndef LAB_PICO2
    ld a4,0(a3)
.else
    lw a4,0(a3)
.endif
    add t4,t4,a4
    bnez t2,compare
    mv t5,a4
    mv t6,a4
compare:
    bgeu a4,t5,not_min
    mv t5,a4
not_min:
    ble a4,t6,not_max
    mv t6,a4
not_max:
    addi t2,t2,1
    j loop
inspect_result:
    li a0,0
    li a7,2
    ecall
