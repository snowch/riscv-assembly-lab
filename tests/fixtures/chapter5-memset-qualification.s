# Technical-only support object for diagnosing pinned compiler's implicit memset.
# This is not an approved learner project part. Never insert automatically.
.option norvc
.text
.globl memset
memset:
    mv t0,a0
    beqz a2,memset_done
memset_loop:
    sb a1,0(t0)
    addi t0,t0,1
    addi a2,a2,-1
    bnez a2,memset_loop
memset_done:
    ret
