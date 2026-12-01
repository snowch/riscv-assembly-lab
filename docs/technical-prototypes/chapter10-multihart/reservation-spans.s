# Full technical flat RAM fixture. Each hart stops at a visible inspection label.
.option norvc
.equ CASE,0
.data
.balign 4096
.space 4088
counter: .dword 0x1122334480000000
guard:   .dword 0x0102030405060708
.text
.globl _start
_start:
    csrr t0,mhartid
    la s1,counter
    bnez t0,peer_start
    li t3,0x5566778890000001
hart0_lr:
    .if CASE == 3
      lr.w.aq t2,(s1)
    .else
      lr.d.aq t2,(s1)
    .endif
hart0_sc:
    .if CASE == 3
      sc.w.rl t4,t3,(s1)
    .else
      sc.d.rl t4,t3,(s1)
    .endif
inspect_result:
    j inspect_result
peer_start:
    .if CASE == 0
      li t1,0x99aa
    .elseif CASE == 1
      li t1,0x0811
    .elseif CASE == 2 || CASE == 3
      li t1,0x8081828384858687
    .else
      li t1,1
    .endif
peer_write:
    .if CASE == 0 || CASE == 1
      sh t1,7(s1)
    .elseif CASE == 2
      sd t1,8(s1)
    .elseif CASE == 3
      sd t1,0(s1)
    .else
      amoadd.d.aqrl t2,t1,(s1)
    .endif
peer_result:
    j peer_result
