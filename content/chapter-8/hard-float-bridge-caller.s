# Complete technical assembly caller and callee; separately compiled C is visible.
.option norvc
.text
.globl _start
_start:
    mv s2,sp
    li t0,0x3ff8000000000000
    fmv.d.x fa0,t0
    li t0,0x4000000000000000
    fmv.d.x fa1,t0
    li t0,0x401c000000000000
    fmv.d.x fs0,t0
    li t0,0x8000000000000000
    fmv.d.x fs1,t0
before_c:
    call c_bridge
after_c:
    fmv.x.d t1,fa0
    fmv.x.d t2,fs0
inspect_result:
    li a0,0
    li a7,2
    ecall

# Explicit assembly function called from the compiled C bridge.
# C needs b after this call, so fa1 and ft0 intentionally clobber.
.globl asm_mul_add
asm_mul_add:
asm_entry:
    addi sp,sp,-16
    fsd fs0,8(sp)
asm_saved:
    fmul.d fs0,fa0,fa1
    fadd.d fa0,fs0,fa1
    li t0,0x7ff8123456789abc
    fmv.d.x fa1,t0
    fmv.d.x ft0,t0
    fld fs0,8(sp)
    addi sp,sp,16
asm_return:
    ret
