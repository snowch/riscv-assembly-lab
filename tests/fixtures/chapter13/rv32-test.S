/* Explicit independent test caller, never linked into learner firmware. */
.option norvc
.text
.globl _start, checked_call
_start:
    la sp,stack_top
    call test_main
    li t0,0x100000
    bnez a0,fail
    li t1,0x5555
    sw t1,0(t0)
park:
    j park
fail:
    li t1,0x13333
    sw t1,0(t0)
    j park

/* checked_call(fn,arg0,arg1): call real routine, verify SP and s0/s1 ABI. */
checked_call:
    addi sp,sp,-32
    sw ra,28(sp)
    sw s0,24(sp)
    sw s1,20(sp)
    sw s2,16(sp)
    mv t0,a0
    mv a0,a1
    mv a1,a2
    mv s2,sp
    li s0,0x12345678
    li s1,0x87654321
    jalr ra,0(t0)
    bne sp,s2,fail_abi
    li t0,0x12345678
    bne s0,t0,fail_abi
    li t0,0x87654321
    bne s1,t0,fail_abi
    lw s2,16(sp)
    lw s1,20(sp)
    lw s0,24(sp)
    lw ra,28(sp)
    addi sp,sp,32
    ret
fail_abi:
    li t0,0x100000
    j fail
