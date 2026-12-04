.option norvc
.text
.globl _start
_start:
    jal ra,run_case
inspect_result:
    li a7,2
    ecall
