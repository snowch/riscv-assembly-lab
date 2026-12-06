# Software interleaving: change ORDER 0/1 to compare a reader before or after the second store. Real RAM reads in one hart, not a concurrent coherence experiment.
.option norvc
.data
.balign 4
words: .word 0,0
.text
.globl _start
_start:
    li t0,0  # ORDER
    la t1,words
    li t2,1
    sw t2,0(t1)
    beqz t0,read_first
    sw t2,4(t1)
read_first:
    lw s0,0(t1)
    lw s1,4(t1)
    sw t2,4(t1)
    lw s2,0(t1)
    lw s3,4(t1)
inspect_result:
    li a0,0
    li a7,2
    ecall
