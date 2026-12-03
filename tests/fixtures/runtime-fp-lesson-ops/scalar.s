# Complete scalar technical FP qualification (not learner source).
.option norvc
.text
.globl _start
_start:
    la t0,lesson_data

# d_halfway_add_false_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x3ca0000000000000
    fmv.d.x ft1,t4
    fadd.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_0:
    nop

# d_mul_overflow_false_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_1:
    nop

# d_mul_underflow_false_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_2:
    nop

# d_cvt_half_false_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0x4004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,0
    csrw frm,t4
    fcvt.w.d t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_3:
    nop

# d_halfway_add_false_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4,1
    csrw frm,t4
    fadd.d ft3,ft0,ft1,dyn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_4:
    nop

# d_mul_overflow_false_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rtz
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_5:
    nop

# d_mul_underflow_false_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rtz
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_6:
    nop

# d_cvt_half_false_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0x4004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fcvt.w.d t1,ft0,rtz
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_7:
    nop

# d_halfway_add_false_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x3ca0000000000000
    fmv.d.x ft1,t4
    fadd.d ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_8:
    nop

# d_mul_overflow_false_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_9:
    nop

# d_mul_underflow_false_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_10:
    nop

# d_cvt_half_false_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0x4004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,2
    csrw frm,t4
    fcvt.w.d t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_11:
    nop

# d_halfway_add_false_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x3ca0000000000000
    fmv.d.x ft1,t4
    li t4,3
    csrw frm,t4
    fadd.d ft3,ft0,ft1,dyn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_12:
    nop

# d_mul_overflow_false_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rup
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_13:
    nop

# d_mul_underflow_false_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rup
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_14:
    nop

# d_cvt_half_false_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0x4004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fcvt.w.d t1,ft0,rup
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_15:
    nop

# d_halfway_add_false_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x3ca0000000000000
    fmv.d.x ft1,t4
    fadd.d ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_16:
    nop

# d_mul_overflow_false_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_17:
    nop

# d_mul_underflow_false_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_18:
    nop

# d_cvt_half_false_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0x4004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,4
    csrw frm,t4
    fcvt.w.d t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_19:
    nop

# d_halfway_add_true_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xbff0000000000000
    fmv.d.x ft0,t4
    li t4,0xbca0000000000000
    fmv.d.x ft1,t4
    fadd.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_20:
    nop

# d_mul_overflow_true_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_21:
    nop

# d_mul_underflow_true_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0x8000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_22:
    nop

# d_cvt_half_true_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xc004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,0
    csrw frm,t4
    fcvt.w.d t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_23:
    nop

# d_halfway_add_true_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xbff0000000000000
    fmv.d.x ft0,t4
    li t4,0xbca0000000000000
    fmv.d.x ft1,t4
    li t4,1
    csrw frm,t4
    fadd.d ft3,ft0,ft1,dyn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_24:
    nop

# d_mul_overflow_true_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rtz
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_25:
    nop

# d_mul_underflow_true_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0x8000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rtz
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_26:
    nop

# d_cvt_half_true_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xc004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fcvt.w.d t1,ft0,rtz
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_27:
    nop

# d_halfway_add_true_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xbff0000000000000
    fmv.d.x ft0,t4
    li t4,0xbca0000000000000
    fmv.d.x ft1,t4
    fadd.d ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_28:
    nop

# d_mul_overflow_true_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_29:
    nop

# d_mul_underflow_true_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0x8000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_30:
    nop

# d_cvt_half_true_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xc004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,2
    csrw frm,t4
    fcvt.w.d t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_31:
    nop

# d_halfway_add_true_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xbff0000000000000
    fmv.d.x ft0,t4
    li t4,0xbca0000000000000
    fmv.d.x ft1,t4
    li t4,3
    csrw frm,t4
    fadd.d ft3,ft0,ft1,dyn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_32:
    nop

# d_mul_overflow_true_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rup
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_33:
    nop

# d_mul_underflow_true_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0x8000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rup
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_34:
    nop

# d_cvt_half_true_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xc004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fcvt.w.d t1,ft0,rup
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_35:
    nop

# d_halfway_add_true_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xbff0000000000000
    fmv.d.x ft0,t4
    li t4,0xbca0000000000000
    fmv.d.x ft1,t4
    fadd.d ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_36:
    nop

# d_mul_overflow_true_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_37:
    nop

# d_mul_underflow_true_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0x8000000000000001
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_38:
    nop

# d_cvt_half_true_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xc004000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,4
    csrw frm,t4
    fcvt.w.d t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_39:
    nop

# d_mul_exact_subnormal
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0010000000000000
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_40:
    nop

# d_mul_exact_boundary
    csrw fflags,zero
    csrw frm,zero
    li t4,0x001fffffffffffff
    fmv.d.x ft0,t4
    li t4,0x3fe0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_41:
    nop

# d_mul_zero_inf
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000000
    fmv.d.x ft0,t4
    li t4,0x7ff0000000000000
    fmv.d.x ft1,t4
    fmul.d ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_42:
    nop

# d_separate_rounding
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000001
    fmv.d.x ft0,t4
    li t4,0x3feffffffffffffe
    fmv.d.x ft1,t4
    li t4,0xbff0000000000000
    fmv.d.x ft2,t4
    fmul.d ft3,ft0,ft1,rne
    fadd.d ft3,ft3,ft2,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_43:
    nop

# d_fused_rounding
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000001
    fmv.d.x ft0,t4
    li t4,0x3feffffffffffffe
    fmv.d.x ft1,t4
    li t4,0xbff0000000000000
    fmv.d.x ft2,t4
    fmadd.d ft3,ft0,ft1,ft2,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_44:
    nop

# d_fused_zero_inf
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000000
    fmv.d.x ft0,t4
    li t4,0x7ff0000000000000
    fmv.d.x ft1,t4
    li t4,0x7ff8000000000000
    fmv.d.x ft2,t4
    fmadd.d ft3,ft0,ft1,ft2,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_45:
    nop

# d_fused_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff8000000000000
    fmv.d.x ft0,t4
    li t4,0x3ff0000000000000
    fmv.d.x ft1,t4
    li t4,0x3ff0000000000000
    fmv.d.x ft2,t4
    fmadd.d ft3,ft0,ft1,ft2,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_46:
    nop

# d_cvt_plus_inf
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff0000000000000
    fmv.d.x ft0,t4
    fcvt.w.d t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_47:
    nop

# d_cvt_minus_inf
    csrw fflags,zero
    csrw frm,zero
    li t4,0xfff0000000000000
    fmv.d.x ft0,t4
    fcvt.w.d t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_48:
    nop

# d_cvt_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff8000000000000
    fmv.d.x ft0,t4
    fcvt.w.d t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_49:
    nop

# d_cvt_snan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff0000000000001
    fmv.d.x ft0,t4
    fcvt.w.d t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_50:
    nop

# d_cvt_positive_overflow
    csrw fflags,zero
    csrw frm,zero
    li t4,0x41e0000000000000
    fmv.d.x ft0,t4
    fcvt.w.d t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_51:
    nop

# d_cvt_negative_min
    csrw fflags,zero
    csrw frm,zero
    li t4,0xc1e0000000000000
    fmv.d.x ft0,t4
    fcvt.w.d t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_52:
    nop

# d_cvt_negative_zero
    csrw fflags,zero
    csrw frm,zero
    li t4,0x8000000000000000
    fmv.d.x ft0,t4
    fcvt.w.d t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_53:
    nop

# d_feq_signed_zero
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000000
    fmv.d.x ft0,t4
    li t4,0x8000000000000000
    fmv.d.x ft1,t4
    feq.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_54:
    nop

# d_feq_ordered
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    feq.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_55:
    nop

# d_feq_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff8000000000000
    fmv.d.x ft0,t4
    li t4,0x3ff0000000000000
    fmv.d.x ft1,t4
    feq.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_56:
    nop

# d_feq_snan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x7ff0000000000001
    fmv.d.x ft1,t4
    feq.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_57:
    nop

# d_flt_signed_zero
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000000
    fmv.d.x ft0,t4
    li t4,0x8000000000000000
    fmv.d.x ft1,t4
    flt.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_58:
    nop

# d_flt_ordered
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    flt.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_59:
    nop

# d_flt_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff8000000000000
    fmv.d.x ft0,t4
    li t4,0x3ff0000000000000
    fmv.d.x ft1,t4
    flt.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_60:
    nop

# d_flt_snan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x7ff0000000000001
    fmv.d.x ft1,t4
    flt.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_61:
    nop

# d_fle_signed_zero
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000000
    fmv.d.x ft0,t4
    li t4,0x8000000000000000
    fmv.d.x ft1,t4
    fle.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_62:
    nop

# d_fle_ordered
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x4000000000000000
    fmv.d.x ft1,t4
    fle.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_63:
    nop

# d_fle_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff8000000000000
    fmv.d.x ft0,t4
    li t4,0x3ff0000000000000
    fmv.d.x ft1,t4
    fle.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_64:
    nop

# d_fle_snan
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,0x7ff0000000000001
    fmv.d.x ft1,t4
    fle.d t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_65:
    nop

# d_class_0
    csrw fflags,zero
    csrw frm,zero
    li t4,0xfff0000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_66:
    nop

# d_class_1
    csrw fflags,zero
    csrw frm,zero
    li t4,0xbff0000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_67:
    nop

# d_class_2
    csrw fflags,zero
    csrw frm,zero
    li t4,0x8000000000000001
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_68:
    nop

# d_class_3
    csrw fflags,zero
    csrw frm,zero
    li t4,0x8000000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_69:
    nop

# d_class_4
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_70:
    nop

# d_class_5
    csrw fflags,zero
    csrw frm,zero
    li t4,0x0000000000000001
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_71:
    nop

# d_class_6
    csrw fflags,zero
    csrw frm,zero
    li t4,0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_72:
    nop

# d_class_7
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff0000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_73:
    nop

# d_class_8
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff0000000000001
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_74:
    nop

# d_class_9
    csrw fflags,zero
    csrw frm,zero
    li t4,0x7ff8000000000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.d t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_75:
    nop

# s_halfway_add_false_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff33800000
    fmv.d.x ft1,t4
    fadd.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_76:
    nop

# s_mul_overflow_false_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_77:
    nop

# s_mul_underflow_false_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_78:
    nop

# s_cvt_half_false_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff40200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,0
    csrw frm,t4
    fcvt.w.s t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_79:
    nop

# s_halfway_add_false_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff33800000
    fmv.d.x ft1,t4
    li t4,1
    csrw frm,t4
    fadd.s ft3,ft0,ft1,dyn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_80:
    nop

# s_mul_overflow_false_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rtz
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_81:
    nop

# s_mul_underflow_false_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rtz
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_82:
    nop

# s_cvt_half_false_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff40200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fcvt.w.s t1,ft0,rtz
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_83:
    nop

# s_halfway_add_false_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff33800000
    fmv.d.x ft1,t4
    fadd.s ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_84:
    nop

# s_mul_overflow_false_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_85:
    nop

# s_mul_underflow_false_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_86:
    nop

# s_cvt_half_false_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff40200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,2
    csrw frm,t4
    fcvt.w.s t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_87:
    nop

# s_halfway_add_false_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff33800000
    fmv.d.x ft1,t4
    li t4,3
    csrw frm,t4
    fadd.s ft3,ft0,ft1,dyn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_88:
    nop

# s_mul_overflow_false_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rup
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_89:
    nop

# s_mul_underflow_false_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rup
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_90:
    nop

# s_cvt_half_false_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff40200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fcvt.w.s t1,ft0,rup
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_91:
    nop

# s_halfway_add_false_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff33800000
    fmv.d.x ft1,t4
    fadd.s ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_92:
    nop

# s_mul_overflow_false_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_93:
    nop

# s_mul_underflow_false_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_94:
    nop

# s_cvt_half_false_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff40200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,4
    csrw frm,t4
    fcvt.w.s t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_95:
    nop

# s_halfway_add_true_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4,0xffffffffb3800000
    fmv.d.x ft1,t4
    fadd.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_96:
    nop

# s_mul_overflow_true_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_97:
    nop

# s_mul_underflow_true_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff80000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_98:
    nop

# s_cvt_half_true_rne
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffc0200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,0
    csrw frm,t4
    fcvt.w.s t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_99:
    nop

# s_halfway_add_true_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4,0xffffffffb3800000
    fmv.d.x ft1,t4
    li t4,1
    csrw frm,t4
    fadd.s ft3,ft0,ft1,dyn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_100:
    nop

# s_mul_overflow_true_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rtz
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_101:
    nop

# s_mul_underflow_true_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff80000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rtz
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_102:
    nop

# s_cvt_half_true_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffc0200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fcvt.w.s t1,ft0,rtz
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_103:
    nop

# s_halfway_add_true_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4,0xffffffffb3800000
    fmv.d.x ft1,t4
    fadd.s ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_104:
    nop

# s_mul_overflow_true_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_105:
    nop

# s_mul_underflow_true_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff80000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rdn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_106:
    nop

# s_cvt_half_true_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffc0200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,2
    csrw frm,t4
    fcvt.w.s t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_107:
    nop

# s_halfway_add_true_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4,0xffffffffb3800000
    fmv.d.x ft1,t4
    li t4,3
    csrw frm,t4
    fadd.s ft3,ft0,ft1,dyn
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_108:
    nop

# s_mul_overflow_true_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rup
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_109:
    nop

# s_mul_underflow_true_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff80000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rup
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_110:
    nop

# s_cvt_half_true_rup
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffc0200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fcvt.w.s t1,ft0,rup
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_111:
    nop

# s_halfway_add_true_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4,0xffffffffb3800000
    fmv.d.x ft1,t4
    fadd.s ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_112:
    nop

# s_mul_overflow_true_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_113:
    nop

# s_mul_underflow_true_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff80000001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rmm
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_114:
    nop

# s_cvt_half_true_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffc0200000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    li t4,4
    csrw frm,t4
    fcvt.w.s t1,ft0,dyn
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_115:
    nop

# s_mul_exact_subnormal
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00800000
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_116:
    nop

# s_mul_exact_boundary
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00ffffff
    fmv.d.x ft0,t4
    li t4,0xffffffff3f000000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_117:
    nop

# s_mul_zero_inf
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000000
    fmv.d.x ft0,t4
    li t4,0xffffffff7f800000
    fmv.d.x ft1,t4
    fmul.s ft3,ft0,ft1,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_118:
    nop

# s_separate_rounding
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f7ffffe
    fmv.d.x ft1,t4
    li t4,0xffffffffbf800000
    fmv.d.x ft2,t4
    fmul.s ft3,ft0,ft1,rne
    fadd.s ft3,ft3,ft2,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_119:
    nop

# s_fused_rounding
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800001
    fmv.d.x ft0,t4
    li t4,0xffffffff3f7ffffe
    fmv.d.x ft1,t4
    li t4,0xffffffffbf800000
    fmv.d.x ft2,t4
    fmadd.s ft3,ft0,ft1,ft2,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_120:
    nop

# s_fused_zero_inf
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000000
    fmv.d.x ft0,t4
    li t4,0xffffffff7f800000
    fmv.d.x ft1,t4
    li t4,0xffffffff7fc00000
    fmv.d.x ft2,t4
    fmadd.s ft3,ft0,ft1,ft2,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_121:
    nop

# s_fused_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7fc00000
    fmv.d.x ft0,t4
    li t4,0xffffffff3f800000
    fmv.d.x ft1,t4
    li t4,0xffffffff3f800000
    fmv.d.x ft2,t4
    fmadd.s ft3,ft0,ft1,ft2,rne
    fmv.x.d t1,ft3
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_122:
    nop

# s_cvt_plus_inf
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f800000
    fmv.d.x ft0,t4
    fcvt.w.s t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_123:
    nop

# s_cvt_minus_inf
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffff800000
    fmv.d.x ft0,t4
    fcvt.w.s t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_124:
    nop

# s_cvt_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7fc00000
    fmv.d.x ft0,t4
    fcvt.w.s t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_125:
    nop

# s_cvt_snan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f800001
    fmv.d.x ft0,t4
    fcvt.w.s t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_126:
    nop

# s_cvt_positive_overflow
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff4f000000
    fmv.d.x ft0,t4
    fcvt.w.s t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_127:
    nop

# s_cvt_negative_min
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffcf000000
    fmv.d.x ft0,t4
    fcvt.w.s t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_128:
    nop

# s_cvt_negative_zero
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff80000000
    fmv.d.x ft0,t4
    fcvt.w.s t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_129:
    nop

# s_feq_signed_zero
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000000
    fmv.d.x ft0,t4
    li t4,0xffffffff80000000
    fmv.d.x ft1,t4
    feq.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_130:
    nop

# s_feq_ordered
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    feq.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_131:
    nop

# s_feq_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7fc00000
    fmv.d.x ft0,t4
    li t4,0xffffffff3f800000
    fmv.d.x ft1,t4
    feq.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_132:
    nop

# s_feq_snan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff7f800001
    fmv.d.x ft1,t4
    feq.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_133:
    nop

# s_flt_signed_zero
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000000
    fmv.d.x ft0,t4
    li t4,0xffffffff80000000
    fmv.d.x ft1,t4
    flt.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_134:
    nop

# s_flt_ordered
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    flt.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_135:
    nop

# s_flt_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7fc00000
    fmv.d.x ft0,t4
    li t4,0xffffffff3f800000
    fmv.d.x ft1,t4
    flt.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_136:
    nop

# s_flt_snan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff7f800001
    fmv.d.x ft1,t4
    flt.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_137:
    nop

# s_fle_signed_zero
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000000
    fmv.d.x ft0,t4
    li t4,0xffffffff80000000
    fmv.d.x ft1,t4
    fle.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_138:
    nop

# s_fle_ordered
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff40000000
    fmv.d.x ft1,t4
    fle.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_139:
    nop

# s_fle_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7fc00000
    fmv.d.x ft0,t4
    li t4,0xffffffff3f800000
    fmv.d.x ft1,t4
    fle.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_140:
    nop

# s_fle_snan
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,0xffffffff7f800001
    fmv.d.x ft1,t4
    fle.s t1,ft0,ft1
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_141:
    nop

# s_class_0
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffff800000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_142:
    nop

# s_class_1
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_143:
    nop

# s_class_2
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff80000001
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_144:
    nop

# s_class_3
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff80000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_145:
    nop

# s_class_4
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_146:
    nop

# s_class_5
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff00000001
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_147:
    nop

# s_class_6
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_148:
    nop

# s_class_7
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f800000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_149:
    nop

# s_class_8
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7f800001
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_150:
    nop

# s_class_9
    csrw fflags,zero
    csrw frm,zero
    li t4,0xffffffff7fc00000
    fmv.d.x ft0,t4
    li t4,8
    csrw fflags,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_151:
    nop

# s_class_invalid_box
    csrw fflags,zero
    csrw frm,zero
    li t4,0x000000003f800000
    fmv.d.x ft0,t4
    fclass.s t1,ft0
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_152:
    nop

# s_cvt_invalid_box
    csrw fflags,zero
    csrw frm,zero
    li t4,0x000000003f800000
    fmv.d.x ft0,t4
    fcvt.w.s t1,ft0,rne
    sd t1,0(t0)
    csrr t2,fflags
    csrr t3,frm
case_153:
    nop

    li a0,0
    li a7,2
    ecall
.data
.align 3
lesson_data: .dword 0
