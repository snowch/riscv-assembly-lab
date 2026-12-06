# Integer call ABI comparison: change two small integer arguments. The callee computes a*b+b using a0/a1, preserves s0 on the stack, and returns a0; no hard-float registers.
.option norvc

.text
.globl _start
_start:
    li s0,77
    li a0,3
    li a1,5
    call mul_add
    mv s1,a0
    j inspect_result
mul_add:
    mul a0,a0,a1
    add a0,a0,a1
    addi sp,sp,-16
    .ifndef LAB_PICO2
    sd s0,0(sp)
    .else
    sw s0,0(sp)
    .endif
    li s0,99
    .ifndef LAB_PICO2
    ld s0,0(sp)
    .else
    lw s0,0(sp)
    .endif
    addi sp,sp,16
    ret
inspect_result:
    li a0,0
    li a7,2
    ecall
