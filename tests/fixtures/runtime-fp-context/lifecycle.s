# Complete technical-only eager FP lifecycle fixture; actual xv6 syscalls.
.option norvc
.data
.balign 8
observed: .space 264
child_status: .word -1
program_name: .asciz "workbench"
fresh_arg: .asciz "fresh"
second_arg: .asciz "second"
.balign 8
args_first: .dword program_name,fresh_arg,0
args_second: .dword program_name,fresh_arg,second_arg,0
.text
.globl _start
_start:
    li t0,2
    beq a0,t0,fresh_first
    li t0,3
    beq a0,t0,fresh_second
    li t0,0x8000000000000000
    fmv.d.x f0,t0
    li t0,0x0000000000000000
    fmv.d.x f1,t0
    li t0,0xffffffff3fc00000
    fmv.d.x f2,t0
    li t0,0x7ff8123456789abc
    fmv.d.x f3,t0
    li t0,0x3ff0000000400004
    fmv.d.x f4,t0
    li t0,0x3ff0000000500005
    fmv.d.x f5,t0
    li t0,0x3ff0000000600006
    fmv.d.x f6,t0
    li t0,0x3ff0000000700007
    fmv.d.x f7,t0
    li t0,0x3ff0000000800008
    fmv.d.x f8,t0
    li t0,0x3ff0000000900009
    fmv.d.x f9,t0
    li t0,0x3ff0000000a0000a
    fmv.d.x f10,t0
    li t0,0x3ff0000000b0000b
    fmv.d.x f11,t0
    li t0,0x3ff0000000c0000c
    fmv.d.x f12,t0
    li t0,0x3ff0000000d0000d
    fmv.d.x f13,t0
    li t0,0x3ff0000000e0000e
    fmv.d.x f14,t0
    li t0,0x3ff0000000f0000f
    fmv.d.x f15,t0
    li t0,0x3ff0000001000010
    fmv.d.x f16,t0
    li t0,0x3ff0000001100011
    fmv.d.x f17,t0
    li t0,0x3ff0000001200012
    fmv.d.x f18,t0
    li t0,0x3ff0000001300013
    fmv.d.x f19,t0
    li t0,0x3ff0000001400014
    fmv.d.x f20,t0
    li t0,0x3ff0000001500015
    fmv.d.x f21,t0
    li t0,0x3ff0000001600016
    fmv.d.x f22,t0
    li t0,0x3ff0000001700017
    fmv.d.x f23,t0
    li t0,0x3ff0000001800018
    fmv.d.x f24,t0
    li t0,0x3ff0000001900019
    fmv.d.x f25,t0
    li t0,0x3ff0000001a0001a
    fmv.d.x f26,t0
    li t0,0x3ff0000001b0001b
    fmv.d.x f27,t0
    li t0,0x3ff0000001c0001c
    fmv.d.x f28,t0
    li t0,0x3ff0000001d0001d
    fmv.d.x f29,t0
    li t0,0x3ff0000001e0001e
    fmv.d.x f30,t0
    li t0,0x3ff0000001f0001f
    fmv.d.x f31,t0
    li t0,1
    csrw frm,t0
    li t0,8
    csrw fflags,t0
    jal ra,sample
parent_before_fork1:
    li a7,1
    ecall
    bltz a0,failed
    beqz a0,child1
    la a0,child_status
    li a7,3
    ecall
    bltz a0,failed
    la t0,child_status
    lw t0,0(t0)
    bnez t0,failed
    jal ra,sample
parent_after_wait1:
    li a7,1
    ecall
    bltz a0,failed
    beqz a0,child2
    la a0,child_status
    li a7,3
    ecall
    bltz a0,failed
    la t0,child_status
    lw t0,0(t0)
    bnez t0,failed
    jal ra,sample
parent_after_wait2:
    la a0,program_name
    la a1,args_first
    li a7,7
    ecall
    j failed
child1:
    jal ra,sample
child1_inherit:
    li t0,0x0000000000000000
    fmv.d.x f0,t0
    li t0,0x8000000000000000
    fmv.d.x f1,t0
    li t0,0xffffffffc0000000
    fmv.d.x f2,t0
    li t0,0x7ff8000012345678
    fmv.d.x f3,t0
    li t0,0x400000000080000c
    fmv.d.x f4,t0
    li t0,0x4000000000a0000f
    fmv.d.x f5,t0
    li t0,0x4000000000c00012
    fmv.d.x f6,t0
    li t0,0x4000000000e00015
    fmv.d.x f7,t0
    li t0,0x4000000001000018
    fmv.d.x f8,t0
    li t0,0x400000000120001b
    fmv.d.x f9,t0
    li t0,0x400000000140001e
    fmv.d.x f10,t0
    li t0,0x4000000001600021
    fmv.d.x f11,t0
    li t0,0x4000000001800024
    fmv.d.x f12,t0
    li t0,0x4000000001a00027
    fmv.d.x f13,t0
    li t0,0x4000000001c0002a
    fmv.d.x f14,t0
    li t0,0x4000000001e0002d
    fmv.d.x f15,t0
    li t0,0x4000000002000030
    fmv.d.x f16,t0
    li t0,0x4000000002200033
    fmv.d.x f17,t0
    li t0,0x4000000002400036
    fmv.d.x f18,t0
    li t0,0x4000000002600039
    fmv.d.x f19,t0
    li t0,0x400000000280003c
    fmv.d.x f20,t0
    li t0,0x4000000002a0003f
    fmv.d.x f21,t0
    li t0,0x4000000002c00042
    fmv.d.x f22,t0
    li t0,0x4000000002e00045
    fmv.d.x f23,t0
    li t0,0x4000000003000048
    fmv.d.x f24,t0
    li t0,0x400000000320004b
    fmv.d.x f25,t0
    li t0,0x400000000340004e
    fmv.d.x f26,t0
    li t0,0x4000000003600051
    fmv.d.x f27,t0
    li t0,0x4000000003800054
    fmv.d.x f28,t0
    li t0,0x4000000003a00057
    fmv.d.x f29,t0
    li t0,0x4000000003c0005a
    fmv.d.x f30,t0
    li t0,0x4000000003e0005d
    fmv.d.x f31,t0
    li t0,3
    csrw frm,t0
    li t0,1
    csrw fflags,t0
    jal ra,sample
child1_own:
    li a7,11
    ecall
    jal ra,sample
child1_syscall:
    li a0,1
    li a7,13
    ecall
    jal ra,sample
child1_sleep1:
    li t0,1500000
child1_compute:
    addi t0,t0,-1
    bnez t0,child1_compute
    jal ra,sample
child1_timer:
    li a0,1
    li a7,13
    ecall
    jal ra,sample
child1_sleep2:
    li a0,0
    li a7,2
    ecall
child2:
    jal ra,sample
child2_inherit:
    li t0,0x8000000000000000
    fmv.d.x f0,t0
    li t0,0x0000000000000000
    fmv.d.x f1,t0
    li t0,0xffffffffbf800000
    fmv.d.x f2,t0
    li t0,0x7ff8abcdef012345
    fmv.d.x f3,t0
    li t0,0x4010000000c00014
    fmv.d.x f4,t0
    li t0,0x4010000000f00019
    fmv.d.x f5,t0
    li t0,0x401000000120001e
    fmv.d.x f6,t0
    li t0,0x4010000001500023
    fmv.d.x f7,t0
    li t0,0x4010000001800028
    fmv.d.x f8,t0
    li t0,0x4010000001b0002d
    fmv.d.x f9,t0
    li t0,0x4010000001e00032
    fmv.d.x f10,t0
    li t0,0x4010000002100037
    fmv.d.x f11,t0
    li t0,0x401000000240003c
    fmv.d.x f12,t0
    li t0,0x4010000002700041
    fmv.d.x f13,t0
    li t0,0x4010000002a00046
    fmv.d.x f14,t0
    li t0,0x4010000002d0004b
    fmv.d.x f15,t0
    li t0,0x4010000003000050
    fmv.d.x f16,t0
    li t0,0x4010000003300055
    fmv.d.x f17,t0
    li t0,0x401000000360005a
    fmv.d.x f18,t0
    li t0,0x401000000390005f
    fmv.d.x f19,t0
    li t0,0x4010000003c00064
    fmv.d.x f20,t0
    li t0,0x4010000003f00069
    fmv.d.x f21,t0
    li t0,0x401000000420006e
    fmv.d.x f22,t0
    li t0,0x4010000004500073
    fmv.d.x f23,t0
    li t0,0x4010000004800078
    fmv.d.x f24,t0
    li t0,0x4010000004b0007d
    fmv.d.x f25,t0
    li t0,0x4010000004e00082
    fmv.d.x f26,t0
    li t0,0x4010000005100087
    fmv.d.x f27,t0
    li t0,0x401000000540008c
    fmv.d.x f28,t0
    li t0,0x4010000005700091
    fmv.d.x f29,t0
    li t0,0x4010000005a00096
    fmv.d.x f30,t0
    li t0,0x4010000005d0009b
    fmv.d.x f31,t0
    li t0,2
    csrw frm,t0
    li t0,20
    csrw fflags,t0
    jal ra,sample
child2_own:
    li a7,11
    ecall
    jal ra,sample
child2_syscall:
    li a0,1
    li a7,13
    ecall
    jal ra,sample
child2_sleep1:
    li t0,1500000
child2_compute:
    addi t0,t0,-1
    bnez t0,child2_compute
    jal ra,sample
child2_timer:
    li a0,1
    li a7,13
    ecall
    jal ra,sample
child2_sleep2:
    li a0,0
    li a7,2
    ecall
fresh_first:
    jal ra,sample
exec_first_zero:
    li t0,0x8000000000000000
    fmv.d.x f0,t0
    li t0,0x0000000000000000
    fmv.d.x f1,t0
    li t0,0xffffffffbf800000
    fmv.d.x f2,t0
    li t0,0x7ff8abcdef012345
    fmv.d.x f3,t0
    li t0,0x4010000000c00014
    fmv.d.x f4,t0
    li t0,0x4010000000f00019
    fmv.d.x f5,t0
    li t0,0x401000000120001e
    fmv.d.x f6,t0
    li t0,0x4010000001500023
    fmv.d.x f7,t0
    li t0,0x4010000001800028
    fmv.d.x f8,t0
    li t0,0x4010000001b0002d
    fmv.d.x f9,t0
    li t0,0x4010000001e00032
    fmv.d.x f10,t0
    li t0,0x4010000002100037
    fmv.d.x f11,t0
    li t0,0x401000000240003c
    fmv.d.x f12,t0
    li t0,0x4010000002700041
    fmv.d.x f13,t0
    li t0,0x4010000002a00046
    fmv.d.x f14,t0
    li t0,0x4010000002d0004b
    fmv.d.x f15,t0
    li t0,0x4010000003000050
    fmv.d.x f16,t0
    li t0,0x4010000003300055
    fmv.d.x f17,t0
    li t0,0x401000000360005a
    fmv.d.x f18,t0
    li t0,0x401000000390005f
    fmv.d.x f19,t0
    li t0,0x4010000003c00064
    fmv.d.x f20,t0
    li t0,0x4010000003f00069
    fmv.d.x f21,t0
    li t0,0x401000000420006e
    fmv.d.x f22,t0
    li t0,0x4010000004500073
    fmv.d.x f23,t0
    li t0,0x4010000004800078
    fmv.d.x f24,t0
    li t0,0x4010000004b0007d
    fmv.d.x f25,t0
    li t0,0x4010000004e00082
    fmv.d.x f26,t0
    li t0,0x4010000005100087
    fmv.d.x f27,t0
    li t0,0x401000000540008c
    fmv.d.x f28,t0
    li t0,0x4010000005700091
    fmv.d.x f29,t0
    li t0,0x4010000005a00096
    fmv.d.x f30,t0
    li t0,0x4010000005d0009b
    fmv.d.x f31,t0
    li t0,2
    csrw frm,t0
    li t0,20
    csrw fflags,t0
    jal ra,sample
exec_first_dirty:
    la a0,program_name
    la a1,args_second
    li a7,7
    ecall
    j failed
fresh_second:
    jal ra,sample
exec_second_zero:
    li a0,0
    li a7,2
    ecall
failed:
    li a0,1
    li a7,2
    ecall
sample:
    la t0,observed
    fsd f0,0(t0)
    fsd f1,8(t0)
    fsd f2,16(t0)
    fsd f3,24(t0)
    fsd f4,32(t0)
    fsd f5,40(t0)
    fsd f6,48(t0)
    fsd f7,56(t0)
    fsd f8,64(t0)
    fsd f9,72(t0)
    fsd f10,80(t0)
    fsd f11,88(t0)
    fsd f12,96(t0)
    fsd f13,104(t0)
    fsd f14,112(t0)
    fsd f15,120(t0)
    fsd f16,128(t0)
    fsd f17,136(t0)
    fsd f18,144(t0)
    fsd f19,152(t0)
    fsd f20,160(t0)
    fsd f21,168(t0)
    fsd f22,176(t0)
    fsd f23,184(t0)
    fsd f24,192(t0)
    fsd f25,200(t0)
    fsd f26,208(t0)
    fsd f27,216(t0)
    fsd f28,224(t0)
    fsd f29,232(t0)
    fsd f30,240(t0)
    fsd f31,248(t0)
    csrr t1,fcsr
    sd t1,256(t0)
    ret
