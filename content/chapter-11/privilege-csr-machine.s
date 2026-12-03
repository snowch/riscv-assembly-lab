.option norvc
.text
.globl _start
_start:
    csrr t0,mhartid
    csrr t1,mstatus
    csrr t2,sstatus
inspect_result:
    j inspect_result
