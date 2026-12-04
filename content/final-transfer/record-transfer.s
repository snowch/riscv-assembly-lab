# Optional complete record-selection and scaling reference (RV64 xv6).
# All inputs and record bytes are visible. Count 0..4, only allocated records.
.option norvc
.text
.globl _start
.globl inspect_result
_start:
    li t0, 3            # record count (0..4)
    li t1, 1            # selected status bits
    li t2, 10           # scale; keep product in range
    la t3, lesson_data
    li t4, 0
    li a0, 0
scan_records:
    bgeu t4, t0, scale_records
    lbu t5, 2(t3)
    and t5, t5, t1
    beqz t5, next_record
    lhu t6, 0(t3)
    add a0, a0, t6
next_record:
    addi t3, t3, 4
    addi t4, t4, 1
    j scan_records
scale_records:
    mv a1, t2
    call scale_total
    j inspect_result
scale_total:
    mul a0, a0, a1
    ret
inspect_result:
    # a0 is the result here; inspect before the explicit normal exit.
    li a0, 0
    li a7, 2            # xv6 exit
    ecall

.data
.balign 4
lesson_data:
    .byte 12,0,1,0
    .byte 7,0,0,0
    .byte 20,0,3,0
    .byte 99,0,1,0
