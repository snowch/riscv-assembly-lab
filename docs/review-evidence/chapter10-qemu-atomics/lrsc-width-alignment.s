# Complete machine-mode technical fixture with explicit trap observation.
.option norvc
.equ WIDTH, 8
.equ BAD_LR, 0
.equ BAD_SC, 0

.data
.balign 8
counter: .dword 0x1122334480000000
guard: .dword 0xcafebabe76543210

.text
.globl _start
_start:
    csrr s0,mhartid
    bnez s0,park
    la t0,trap_handler
    csrw mtvec,t0
    la s1,counter
    addi s2,s1,BAD_LR
    addi s3,s1,BAD_SC
    li t4,-1
    li t6,0x5566778890000001
try_lr:
    .if WIDTH == 4
      lr.w.aq t2,(s2)
    .else
      lr.d.aq t2,(s2)
    .endif
    mv t3,t6
try_sc:
    .if WIDTH == 4
      sc.w.rl t4,t3,(s3)
    .else
      sc.d.rl t4,t3,(s3)
    .endif
    ld t5,0(s1)
inspect_result:
    j park

.balign 4
trap_handler:
    csrr s4,mcause
    csrr s5,mepc
    csrr s6,mtval
inspect_trap:
    j park

park:
    wfi
    j park
