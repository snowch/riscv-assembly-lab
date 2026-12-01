# start.s
.option norvc
.option norelax
.text
.globl _start
_start:
    li a0,7
call_site:
    call increment
return_here:
    mv s1,a0
inspect_result:
    li a0,0
    li a7,2
    ecall
