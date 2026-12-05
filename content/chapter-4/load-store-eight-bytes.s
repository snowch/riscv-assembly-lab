.option norvc
# RV64 inside .ifndef LAB_PICO2; RV32 after .else.
.data
.balign 8
lesson_data:
  .dword 0x0102030405060708
  .dword 0x1122334455667788
  .dword 0
.text
.globl _start
_start:
    la t0, lesson_data
.ifndef LAB_PICO2
    ld t1, 8(t0)
    sd t1, 16(t0)
.else
    lw t1, 8(t0)
    lw t2, 12(t0)
    sw t1, 16(t0)
    sw t2, 20(t0)
.endif
    addi a0, x0, 0
    addi a7, x0, 2
    ecall
