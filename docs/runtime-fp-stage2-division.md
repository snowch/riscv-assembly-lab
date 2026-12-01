# FP division repair stage 2 (#84)

Scoped response to independent review of #85 stage-1 exact `1461cb3b009c650b97ed142f3799af04f4f75ae3` (comment 7296837651), continuing the same draft. No product UI, learner content, guest context/ABI or #88 memory candidate changes. All evidence is actual technical runtime fixtures.

## Actual baseline and repair

The stage-1 WASM+xv6 baseline really returned positive infinity/DZ for both 1/-0 and 0/0; FDIV.S hit WASM unreachable before the result. See baseline log (the trapped instance also failed cleanup, not a completed run). FDIV.D used host comparison against zero before negative-zero; FDIV.S had no decoder. Stage 2 uses the existing locked APFloat software representation and raw bits, canonical NaN, narrow NaN boxing, explicit or dynamic rounding and accrued architectural exception flags.

Two additional boundary findings during qualification:
- APFloat directed exponent-overflow saturation returns the largest finite encoding with INEXACT alone. The actual max-finite/0.5 RTZ guest initially missed OF. The scoped adapter checks the exact quotient's exponent range via operand exponents and exact normalized significands, adding OF to NX only for true exponent overflow; exact largest-finite division does not spuriously set flags.
- At the normal/subnormal boundary, full-precision rounding with unbounded exponent can still be tiny even if the subnormal-grid rounded result is min normal. Actual QEMU raw-register diagnostic confirmed UF+NX for max-subnormal / next-below-one RUP (both S and D), whereas initial APFloat returned only NX. The scoped adapter compares exact normalized significands with integer products at the relevant precision/rounding boundary. The resulting raw bits and flags match independent QEMU; no host float shortcuts. This correction is scoped to FDIV.S/D, not a claim that every other APFloat operation's edge statuses qualify.

Stage 1 archive retained. Incremental stage 2 patch and complete source archive, same locked dependency and licences, Rust 1.85.1 / wasm-bindgen 0.2.100, actual boot checkpoint regenerated. WASM SHA256 `533aef6e7794e6241650e3d7c1cf0485c4e7c04c3e4fa9279ab831e1805dba9d`; checkpoint SHA256 `c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86`. No guest image change. #88 remains separately scoped; final integration needs combined source rebuild and requalification, not selecting a competing binary.

## Actual scoped qualification

- `RISCV_QEMU=/path/to/qemu-riscv64 node tools/check-fp-division.js`: **134/134 actual pinned GNU/WASM+xv6 cases and 134/134 independent Linux QEMU 10.0.13 cases**; both compare actual FPR bits moved through integer instructions, real fflags/frm, raw stored bytes, and genuine guest return. Linux check uses explicit per-case register and 800 individual byte assertions and separately disclosed Linux exit. Complete technical source checked in; no hidden learner reporter. All four signed finite/zero combinations, 0/0, infinity/infinity, signed zero outputs, quiet/signalling NaNs, invalid boxing, exact, both signed 1/3 across all explicit/dynamic modes, exact/subnormal and inexact underflow, signed overflow in all modes, min-normal encoding boundary, sticky and clear flags. No broad F/D or all-interesting-vector claim.
- Existing stage-1 exact 56/56 guest and QEMU cases rerun on stage 2, now **364 individual independent QEMU memory-byte assertions** in addition to registers. No change to complete stage-1 guest source.
- Native Rust library 36 passed, 11 inherited ignored. A persistent Node CI suite test invokes both complete strict guest fixtures without requiring external QEMU; independent QEMU commands remain standalone. Targeted Node suite 23/23 passed, including both new CI smoke tests, actual integer/jump/debugger and C regressions, cold/restored checkpoint and offline release tests.
- Independent clean archive extraction rebuilt JS/WASM byte-for-byte. 42 pinned asset checks and checkpoint reproducibility pass. Exact logs, source/artifact hashes and commands in [review evidence](review-evidence/fp-stage2-1461cb3/).

## Remaining gate

This is not general F/D qualification. Remaining arithmetic (sub/mul/sqrt/fused), min/max/class/sign, comparisons, conversions, expanded rounding/trap vectors and other operations' boundary flags, guest FP context/FS policy, hard-float ABI, raw FPR debugger, actual production browser replay and integrated full CI/independent exact-head review remain mandatory. No FP curriculum activation. No merge.
