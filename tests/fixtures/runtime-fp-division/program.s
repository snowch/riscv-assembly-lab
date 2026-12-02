# Complete FDIV.S/D technical qualification program (not learner source).
.option norvc
.text
.globl _start
_start:
    la t0, lesson_data

# d_one_pos_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x0000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_0:
    nop

# d_one_neg_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x8000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_1:
    nop

# d_neg_one_pos_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x0000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_2:
    nop

# d_neg_one_neg_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x8000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_3:
    nop

# d_zero_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x0000000000000000
    fmv.d.x ft0,t4
    li t4, 0x0000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_4:
    nop

# d_neg_zero_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x8000000000000000
    fmv.d.x ft0,t4
    li t4, 0x0000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_5:
    nop

# d_inf_inf
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x7ff0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_6:
    nop

# d_inf_neg_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x8000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_7:
    nop

# d_zero_neg_one
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x0000000000000000
    fmv.d.x ft0,t4
    li t4, 0xbff0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_8:
    nop

# d_neg_zero_one
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x8000000000000000
    fmv.d.x ft0,t4
    li t4, 0x3ff0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_9:
    nop

# d_finite_neg_inf
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0xfff0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_10:
    nop

# d_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7ff8000000001234
    fmv.d.x ft0,t4
    li t4, 0x3ff0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_11:
    nop

# d_snan
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x7ff0000000001234
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_12:
    nop

# d_qnan_snan
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7ff8000000001234
    fmv.d.x ft0,t4
    li t4, 0x7ff0000000001234
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_13:
    nop

# d_exact_half
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_14:
    nop

# d_exact_subnormal
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x0010000000000000
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_15:
    nop

# d_third_positive_rne_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_16:
    nop

# d_third_positive_rne_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,0
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_17:
    nop

# d_third_positive_rtz_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_18:
    nop

# d_third_positive_rtz_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,1
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_19:
    nop

# d_third_positive_rdn_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_20:
    nop

# d_third_positive_rdn_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,2
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_21:
    nop

# d_third_positive_rup_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_22:
    nop

# d_third_positive_rup_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,3
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_23:
    nop

# d_third_positive_rmm_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_24:
    nop

# d_third_positive_rmm_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,4
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_25:
    nop

# d_third_negative_rne_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_26:
    nop

# d_third_negative_rne_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,0
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_27:
    nop

# d_third_negative_rtz_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_28:
    nop

# d_third_negative_rtz_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,1
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_29:
    nop

# d_third_negative_rdn_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_30:
    nop

# d_third_negative_rdn_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,2
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_31:
    nop

# d_third_negative_rup_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_32:
    nop

# d_third_negative_rup_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,3
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_33:
    nop

# d_third_negative_rmm_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_34:
    nop

# d_third_negative_rmm_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xbff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4008000000000000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,4
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_35:
    nop

# d_underflow_positive_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x0000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    li t4,0
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_36:
    nop

# d_underflow_positive_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x0000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_37:
    nop

# d_underflow_positive_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x0000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    li t4,2
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_38:
    nop

# d_underflow_positive_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x0000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_39:
    nop

# d_underflow_positive_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x0000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    li t4,4
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_40:
    nop

# d_underflow_negative_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x8000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    li t4,0
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_41:
    nop

# d_underflow_negative_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x8000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_42:
    nop

# d_underflow_negative_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x8000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    li t4,2
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_43:
    nop

# d_underflow_negative_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x8000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_44:
    nop

# d_underflow_negative_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x8000000000000001
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    li t4,4
    csrw frm,t4
    fdiv.d ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_45:
    nop

# d_overflow_positive_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_46:
    nop

# d_overflow_positive_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_47:
    nop

# d_overflow_positive_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_48:
    nop

# d_overflow_positive_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_49:
    nop

# d_overflow_positive_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_50:
    nop

# d_overflow_negative_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_51:
    nop

# d_overflow_negative_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_52:
    nop

# d_overflow_negative_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_53:
    nop

# d_overflow_negative_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_54:
    nop

# d_overflow_negative_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fe0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_55:
    nop

# d_largest_exact_positive
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x7fefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3ff0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_56:
    nop

# d_largest_exact_negative
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffefffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3ff0000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_57:
    nop

# d_tininess_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x000fffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fefffffffffffff
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_58:
    nop

# d_tininess_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x000fffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x3fefffffffffffff
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_59:
    nop

# d_tininess_midpoint_positive_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x001fffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_60:
    nop

# d_tininess_midpoint_positive_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x001fffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_61:
    nop

# d_tininess_midpoint_negative_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x801fffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_62:
    nop

# d_tininess_midpoint_negative_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x801fffffffffffff
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    fdiv.d ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_63:
    nop

# d_sticky_dz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x0000000000000000
    fmv.d.x ft1,t4
    li t4,1
    csrw fflags,t4
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_64:
    nop

# d_clear_exact
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x3ff0000000000000
    fmv.d.x ft0,t4
    li t4, 0x4000000000000000
    fmv.d.x ft1,t4
    li t4,31
    csrw fflags,t4
    csrw fflags,zero
    fdiv.d ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsd ft2,8(t0)
    ld t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_65:
    nop

# s_one_pos_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff00000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_66:
    nop

# s_one_neg_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff80000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_67:
    nop

# s_neg_one_pos_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff00000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_68:
    nop

# s_neg_one_neg_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff80000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_69:
    nop

# s_zero_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00000000
    fmv.d.x ft0,t4
    li t4, 0xffffffff00000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_70:
    nop

# s_neg_zero_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80000000
    fmv.d.x ft0,t4
    li t4, 0xffffffff00000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_71:
    nop

# s_inf_inf
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff7f800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_72:
    nop

# s_inf_neg_zero
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff80000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_73:
    nop

# s_zero_neg_one
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00000000
    fmv.d.x ft0,t4
    li t4, 0xffffffffbf800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_74:
    nop

# s_neg_zero_one
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80000000
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_75:
    nop

# s_finite_neg_inf
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffffff800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_76:
    nop

# s_qnan
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7fc12345
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_77:
    nop

# s_snan
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff7f812345
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_78:
    nop

# s_qnan_snan
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7fc12345
    fmv.d.x ft0,t4
    li t4, 0xffffffff7f812345
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_79:
    nop

# s_exact_half
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_80:
    nop

# s_exact_subnormal
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_81:
    nop

# s_invalid_box_lhs
    csrw fflags,zero
    csrw frm,zero
    li t4, 0x000000003f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_82:
    nop

# s_invalid_box_rhs
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0x000000003f800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_83:
    nop

# s_third_positive_rne_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_84:
    nop

# s_third_positive_rne_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,0
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_85:
    nop

# s_third_positive_rtz_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_86:
    nop

# s_third_positive_rtz_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,1
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_87:
    nop

# s_third_positive_rdn_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_88:
    nop

# s_third_positive_rdn_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,2
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_89:
    nop

# s_third_positive_rup_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_90:
    nop

# s_third_positive_rup_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,3
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_91:
    nop

# s_third_positive_rmm_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_92:
    nop

# s_third_positive_rmm_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,4
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_93:
    nop

# s_third_negative_rne_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_94:
    nop

# s_third_negative_rne_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,0
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_95:
    nop

# s_third_negative_rtz_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_96:
    nop

# s_third_negative_rtz_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,1
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_97:
    nop

# s_third_negative_rdn_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_98:
    nop

# s_third_negative_rdn_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,2
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_99:
    nop

# s_third_negative_rup_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_100:
    nop

# s_third_negative_rup_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,3
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_101:
    nop

# s_third_negative_rmm_explicit
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_102:
    nop

# s_third_negative_rmm_dynamic
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffbf800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40400000
    fmv.d.x ft1,t4
    li t4,16
    csrw fflags,t4
    li t4,4
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_103:
    nop

# s_underflow_positive_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    li t4,0
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_104:
    nop

# s_underflow_positive_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_105:
    nop

# s_underflow_positive_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    li t4,2
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_106:
    nop

# s_underflow_positive_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_107:
    nop

# s_underflow_positive_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    li t4,4
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_108:
    nop

# s_underflow_negative_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    li t4,0
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_109:
    nop

# s_underflow_negative_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_110:
    nop

# s_underflow_negative_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    li t4,2
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_111:
    nop

# s_underflow_negative_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_112:
    nop

# s_underflow_negative_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80000001
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    li t4,4
    csrw frm,t4
    fdiv.s ft2,ft0,ft1,dyn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_113:
    nop

# s_overflow_positive_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_114:
    nop

# s_overflow_positive_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_115:
    nop

# s_overflow_positive_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_116:
    nop

# s_overflow_positive_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_117:
    nop

# s_overflow_positive_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_118:
    nop

# s_overflow_negative_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_119:
    nop

# s_overflow_negative_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_120:
    nop

# s_overflow_negative_rdn
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rdn
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_121:
    nop

# s_overflow_negative_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_122:
    nop

# s_overflow_negative_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_123:
    nop

# s_largest_exact_positive
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff7f7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_124:
    nop

# s_largest_exact_negative
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffffff7fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f800000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_125:
    nop

# s_tininess_rup
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff007fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f7fffff
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rup
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_126:
    nop

# s_tininess_rtz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff007fffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff3f7fffff
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rtz
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_127:
    nop

# s_tininess_midpoint_positive_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00ffffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_128:
    nop

# s_tininess_midpoint_positive_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff00ffffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_129:
    nop

# s_tininess_midpoint_negative_rne
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80ffffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_130:
    nop

# s_tininess_midpoint_negative_rmm
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff80ffffff
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    fdiv.s ft2,ft0,ft1,rmm
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_131:
    nop

# s_sticky_dz
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff00000000
    fmv.d.x ft1,t4
    li t4,1
    csrw fflags,t4
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_132:
    nop

# s_clear_exact
    csrw fflags,zero
    csrw frm,zero
    li t4, 0xffffffff3f800000
    fmv.d.x ft0,t4
    li t4, 0xffffffff40000000
    fmv.d.x ft1,t4
    li t4,31
    csrw fflags,t4
    csrw fflags,zero
    fdiv.s ft2,ft0,ft1,rne
    fmv.x.d t1,ft2
    fsw ft2,8(t0)
    lw t2,8(t0)
    csrr t3,fflags
    csrr t5,frm
case_133:
    nop

    li a0,0
    li a7,2
    ecall
.data
.align 3
lesson_data:
    .dword 0, 0
