.option norvc
.text
.globl _start
_start:
    li t0,0x3ff8000000000000
    fmv.d.x fa0,t0
    li t0,0x4000000000000000
    fmv.d.x fa1,t0
    li t0,0x401c000000000000
    fmv.d.x fs0,t0
    jal ra,mul_add
after_call:
    fmv.x.d t1,fa0
    fmv.x.d t2,fs0
inspect_result:
    li a0,0
    li a7,2
    ecall
mul_add:
    addi sp,sp,-16
    fsd fs0,8(sp)
    fmul.d fs0,fa0,fa1
    fadd.d fa0,fs0,fa1
    # TODO: restore saved fs0
    addi sp,sp,16
    ret
