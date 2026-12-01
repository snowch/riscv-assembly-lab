# Explicit technical fixture, not learner source; all FPR bits sampled into visible data.
.option norvc
.data
.balign 8
observed: .space 264
child_status: .word -1
.text
.globl _start
_start:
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
parent_before_fork:
    li a7,1
    ecall
    bltz a0,failed
    beqz a0,child
    la a0,child_status
    li a7,3
    ecall
    bltz a0,failed
    jal ra,sample
parent_resumed:
    li a0,0
    li a7,2
    ecall
child:
    jal ra,sample
child_inherited:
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
child_checkpoint:
    li a0,1
    li a7,13
    ecall
    jal ra,sample
child_resumed:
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
