.option norvc
.equ DELTA,10000
.text
.globl _start
_start:
    li t0,0x0200bff8
    li t1,0x02004000
    ld s0,0(t0)
    li t2,DELTA
    add s1,s0,t2
    sd s1,0(t1)
wait_tick:
    ld s2,0(t0)
    bltu s2,s1,wait_tick
inspect_result:
    li t2,-1
    sd t2,0(t1)
park:
    wfi
    j park
