.option norvc
.text
.globl _start
_start:
    li t2,17
fault_here:
    sfence.vma x0,x0
inspect_result:
    li a0,0
    li a7,2
    ecall
