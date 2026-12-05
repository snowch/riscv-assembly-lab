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
    # TODO: sum a1 elements starting at a0; return sum in a0.
    li a0,0
    jalr x0,0(ra)
copy_bounded:
    # TODO: bounded scan and copy; return status in a0 and length/count in a1.
    li a0,1
    li a1,0
    jalr x0,0(ra)
