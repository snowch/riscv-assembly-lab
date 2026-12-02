# Complete runtime qualification program (not learner source).
.option norvc
.text
.globl _start
_start:
    la t0, lesson_data

# single_move_0
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x0000000000000000
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_0:
    nop

# single_move_80000000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x0000000080000000
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_1:
    nop

# single_move_3fc00000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x000000003fc00000
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_2:
    nop

# single_move_bfc00000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x00000000bfc00000
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_3:
    nop

# single_move_1
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x0000000000000001
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_4:
    nop

# single_move_7fffff
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x00000000007fffff
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_5:
    nop

# single_move_7f800000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x000000007f800000
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_6:
    nop

# single_move_ff800000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x00000000ff800000
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_7:
    nop

# single_move_7fc12345
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x000000007fc12345
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_8:
    nop

# single_move_7f812345
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x000000007f812345
    sw t4, 0(t0)
    flw ft0, 0(t0)
    fsw ft0, 8(t0)
    fmv.x.w t1, ft0
    fmv.x.d t2, ft0
    fmv.w.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_9:
    nop

# double_move_0
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x0000000000000000
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_10:
    nop

# double_move_8000000000000000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x8000000000000000
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_11:
    nop

# double_move_3ff8000000000000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff8000000000000
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_12:
    nop

# double_move_bff8000000000000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff8000000000000
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_13:
    nop

# double_move_1
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x0000000000000001
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_14:
    nop

# double_move_fffffffffffff
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x000fffffffffffff
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_15:
    nop

# double_move_7ff0000000000000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x7ff0000000000000
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_16:
    nop

# double_move_fff0000000000000
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xfff0000000000000
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_17:
    nop

# double_move_7ff8000000001234
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x7ff8000000001234
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_18:
    nop

# double_move_7ff0000000001234
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x7ff0000000001234
    sd t4, 0(t0)
    fld ft0, 0(t0)
    fsd ft0, 8(t0)
    fmv.x.d t1, ft0
    ld t2, 8(t0)
    fmv.d.x ft1, t1
    fmv.x.d t3, ft1
    csrr t5, fflags
case_19:
    nop

# single_add_exact
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff3fc00000
    fmv.d.x ft0, t4
    li t4, 0xffffffff40100000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_20:
    nop

# single_add_negative_zero
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff80000000
    fmv.d.x ft0, t4
    li t4, 0xffffffff80000000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_21:
    nop

# single_add_opposite_zero
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff00000000
    fmv.d.x ft0, t4
    li t4, 0xffffffff80000000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_22:
    nop

# single_add_down_zero
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff00000000
    fmv.d.x ft0, t4
    li t4, 0xffffffff80000000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rdn
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_23:
    nop

# single_add_subnormal
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff00000001
    fmv.d.x ft0, t4
    li t4, 0xffffffff00000001
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_24:
    nop

# single_add_largest_subnormal
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff007fffff
    fmv.d.x ft0, t4
    li t4, 0xffffffff00000001
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_25:
    nop

# single_add_overflow
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff7f7fffff
    fmv.d.x ft0, t4
    li t4, 0xffffffff7f7fffff
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_26:
    nop

# single_add_infinities
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff7f800000
    fmv.d.x ft0, t4
    li t4, 0xffffffffff800000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_27:
    nop

# single_add_qnan
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff7fc12345
    fmv.d.x ft0, t4
    li t4, 0xffffffff3fc00000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_28:
    nop

# single_add_snan
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff7f812345
    fmv.d.x ft0, t4
    li t4, 0xffffffff3fc00000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_29:
    nop

# single_add_unboxed
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x000000003fc00000
    fmv.d.x ft0, t4
    li t4, 0xffffffff3fc00000
    fmv.d.x ft1, t4
    fadd.s ft2, ft0, ft1, rne
    fmv.x.d t1, ft2
    fsw ft2, 8(t0)
    lw t2, 8(t0)
    csrr t3, fflags
    csrr t5, frm
case_30:
    nop

# double_add_positive_rne_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_31:
    nop

# double_add_positive_rne_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 0
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_32:
    nop

# double_add_positive_rtz_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_33:
    nop

# double_add_positive_rtz_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 1
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_34:
    nop

# double_add_positive_rdn_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_35:
    nop

# double_add_positive_rdn_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 2
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_36:
    nop

# double_add_positive_rup_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_37:
    nop

# double_add_positive_rup_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 3
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_38:
    nop

# double_add_positive_rmm_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_39:
    nop

# double_add_positive_rmm_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0, t4
    li t4, 0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 4
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_40:
    nop

# double_add_negative_rne_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_41:
    nop

# double_add_negative_rne_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 0
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_42:
    nop

# double_add_negative_rtz_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_43:
    nop

# double_add_negative_rtz_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 1
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_44:
    nop

# double_add_negative_rdn_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_45:
    nop

# double_add_negative_rdn_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 2
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_46:
    nop

# double_add_negative_rup_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_47:
    nop

# double_add_negative_rup_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 3
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_48:
    nop

# double_add_negative_rmm_explicit
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    fadd.d ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_49:
    nop

# double_add_negative_rmm_dynamic
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0, t4
    li t4, 0xbca0000000000000
    fmv.d.x ft1,t4
    li t4, 16
    csrw fflags, t4
    li t4, 4
    csrw frm, t4
    fadd.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_50:
    nop

# double_add_exact_after_clear
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff8000000000000
    fmv.d.x ft0,t4
    li t4, 0x4002000000000000
    fmv.d.x ft1,t4
    li t4,31
    csrw fflags,t4
    csrw fflags,zero
    fadd.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_51:
    nop

# narrow_exact
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x3ff8000000000000
    fmv.d.x ft0,t4
    fcvt.s.d ft2,ft0,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_52:
    nop

# widen_exact
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffffbfc00000
    fmv.d.x ft0,t4
    fcvt.d.s ft2,ft0
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_53:
    nop

# widen_invalid_box
    csrw fflags, zero
    csrw frm, zero
    li t4, 0x000000003fc00000
    fmv.d.x ft0,t4
    fcvt.d.s ft2,ft0
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_54:
    nop

# widen_snan
    csrw fflags, zero
    csrw frm, zero
    li t4, 0xffffffff7f812345
    fmv.d.x ft0,t4
    fcvt.d.s ft2,ft0
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_55:
    nop

    li a0, 0
    li a7, 2
    ecall
.data
.align 3
lesson_data:
    .dword 0, 0
