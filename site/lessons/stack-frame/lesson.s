.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.text
.globl _start
_start:
    addi a0, x0, 7
    addi a1, x0, 5
    jal ra, add_then_double
after_call:
    addi t2, a0, 0
inspect_result:
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
add_pair:
    add a0, a0, a1
    jalr x0, 0(ra)
add_then_double:
    addi sp, sp, -16
.ifndef LAB_PICO2
    sd ra, 8(sp)
.else
    sw ra, 8(sp)
.endif
    jal ra, add_pair
after_inner:
    add a0, a0, a0
.ifndef LAB_PICO2
    ld ra, 8(sp)
.else
    lw ra, 8(sp)
.endif
    addi sp, sp, 16
    jalr x0, 0(ra)
