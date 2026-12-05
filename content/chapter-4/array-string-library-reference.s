.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.data
.balign 8
array: .dword 4,-1,8,0
src: .byte 65,66,0,90
dst: .byte 170,170,170,170
guard: .byte 204
.text
.globl _start
_start:
    la a0,array
    li a1,3
    jal ra,sum_array
    mv s1,a0
    la a0,src
    la a1,dst
    li a2,4
    li a3,4
    jal ra,copy_bounded
    mv s2,a0
    mv s3,a1
inspect_result:
    li a0,0
    li a7,2
    ecall
sum_array:
    li t0,0
sum_loop:
    beqz a1,sum_done
.ifndef LAB_PICO2
    ld t1,0(a0)
.else
    lw t1,0(a0)
.endif
    add t0,t0,t1
    addi a0,a0,8
    addi a1,a1,-1
    j sum_loop
sum_done:
    mv a0,t0
    jalr x0,0(ra)
copy_bounded:
    li t0,0
scan_loop:
    bgeu t0,a2,no_nul
    add t1,a0,t0
    lbu t2,0(t1)
    beqz t2,found_nul
    addi t0,t0,1
    j scan_loop
found_nul:
    addi t3,t0,1
    bgtu t3,a3,no_room
    li t4,0
copy_loop:
    bgeu t4,t3,copied
    add t1,a0,t4
    lbu t2,0(t1)
    add t1,a1,t4
    sb t2,0(t1)
    addi t4,t4,1
    j copy_loop
copied:
    li a0,0
    j copy_done
no_nul:
    li a0,1
    j copy_done
no_room:
    li a0,2
copy_done:
    mv a1,t0
    jalr x0,0(ra)
