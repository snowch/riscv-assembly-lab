# Full technical fixture for explicit atomic address and reservation controls.
.option norvc
.equ WIDTH,8
.equ MODE,0
.data
.balign 8
counter: .dword 0x1122334480000000
guard:   .dword 0xcafebabe76543210
.text
.globl _start
_start:
    la t0,trap_handler
    csrw mtvec,t0
    la s1,counter
    li t2,-2
    li t4,-1
    li t5,-1
    li t6,-1
    li t3,0x5566778890000001
    mv s2,s1
    .if MODE == 5
      addi s2,s2,WIDTH/2
    .endif
try_lr:
    .if MODE != 3 && MODE < 7
      .if WIDTH == 4
        lr.w.aq t2,(s2)
      .else
        lr.d.aq t2,(s2)
      .endif
    .endif
    mv s2,s1
    .if MODE == 2
      addi s2,s2,8
    .elseif MODE == 3 || MODE == 4 || MODE == 8
      li s2,0x80400000
    .elseif MODE == 6 || MODE == 7
      addi s2,s2,WIDTH/2
    .endif
try_atomic:
    .if MODE >= 7
      .if WIDTH == 4
        amoadd.w.aqrl t6,t3,(s2)
      .else
        amoadd.d.aqrl t6,t3,(s2)
      .endif
    .else
      .if (WIDTH == 4 && MODE != 1) || (WIDTH == 8 && MODE == 1)
        sc.w.rl t4,t3,(s2)
      .else
        sc.d.rl t4,t3,(s2)
      .endif
try_second:
      .if WIDTH == 4
        sc.w.rl t5,t3,(s1)
      .else
        sc.d.rl t5,t3,(s1)
      .endif
    .endif
inspect_result:
    j inspect_result
.balign 4
trap_handler:
    csrr s4,mcause
    csrr s5,mepc
    csrr s6,mtval
inspect_trap:
    j inspect_trap
