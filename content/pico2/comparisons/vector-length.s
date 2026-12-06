# Scalar chunk calculation: change AVL (0–11) and capacity (1–4). Compute a software chunk length and remaining elements; not architectural vl/vtype.
.option norvc

.text
.globl _start
_start:
    li t0,11
    li t1,4
    mv t3,t0
    bltu t0,t1,selected
    mv t3,t1
selected:
    sub t4,t0,t3
inspect_result:
    li a0,0
    .ifndef LAB_PICO2
    li a7,93
    .else
    li a7,2
    .endif
    ecall
