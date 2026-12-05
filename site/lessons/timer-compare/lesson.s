.option norvc
.equ DELTA,10000
.text
.globl _start
_start:
.ifdef LAB_PICO2
    # Poll elapsed microseconds, not a hardware interrupt.
    li s3,DELTA
    li t0,1000000
    bgtu s3,t0,invalid_delta
    call time_us_64
    mv s0,a0
wait_tick:
    call time_us_64
    sub s2,a0,s0
    bltu s2,s3,wait_tick
    li s1,0
    j inspect_result
invalid_delta:
    li s1,1
    li s2,0
inspect_result:
    li a0,0
    li a7,2
    ecall
.else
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
.endif
