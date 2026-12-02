# FP runtime repair stage 1 (#84)

This is a scoped engineering checkpoint, not general F/D qualification and not curriculum approval. It follows #80 / #82 (three actual pinned guest failures) and #84. Base main: `c0d12db6cd4d50792afec82a07ee68488d0087e6`. No UI, catalogue, exercise, or guest kernel change.

## Implementation and provenance

- FPR storage is raw FLEN=64 bits. FLW and FMV.W.X produce NaN-boxed binary32; FSW writes the low 32 bits, FMV.X.W sign-extends the low 32 bits, and FLD/FSD/FMV.X.D/FMV.D.X preserve all 64 bits.
- FADD.S and FADD.D use locked software arithmetic (rustc_apfloat v0.2.3+llvm-462a31f5a5ab) for all five legal rounding modes and dynamic frm. Exceptions accrue in fflags, and arithmetic returns canonical NaN. Invalid binary32 boxing is interpreted as canonical quiet NaN.
- Existing FCVT.S.D and FCVT.D.S use the same representation, software format conversion and flags. Other existing floating arithmetic retains former incomplete semantics (no claims).
- The JALR source archive is the original base. The incremental patch, full patched workspace archive, Rust 1.85.1 / wasm-bindgen 0.2.100 commands, dependency lock/checksums and license notices are distributed with the release. The original upstream is still 8ee69d7a5dc7ef6d8b2bda96bf86d2923f2cf176. WASM SHA256: `8493478d4002c2472ba96eb5eff7edb101eeb9c9ba81a7a7b83253cac9ec4b00`; fresh actual pre-filesystem boot checkpoint SHA256 `857d7d52f8c5225cd05ac776620d77c6e59af13dd4b52d01ceb56ae795ce9b29`. Existing kernel and disk unchanged.

## Genuine scoped qualification

Run `RISCV_QEMU=/path/to/qemu-riscv64 node tools/check-fp-representation.js`. The checked-in complete `tests/fixtures/runtime-fp-representation/program.s` is assembled/linked with the real pinned GNU WASM pipeline and executed in the actual WASM CPU with the real xv6 kernel and filesystem. Each labelled pause checks sampled integer registers and bounded actual memory bytes; FPR bits are observed through explicit ISA transfers, not a fabricated FPR API. The test finishes the actual guest program and observes shell return. A separately linked Linux ELF executes the same case instruction bodies with explicit expected-value assertions under independent QEMU user-mode 10.0.13. This is a capability fixture, not hidden learner code or an ABI equivalence claim.

- **56/56 actual guest cases, 56/56 independent QEMU case assertions:** raw moves/load/store for signed zeros, finite values, subnormal boundaries, infinities, qNaN and sNaN payloads; single-precision addition including invalid boxing, NaNs, zeros, overflow and subnormal; double halfway positive/negative addition for all five modes explicit and dynamic, sticky/cleared flags; four format-conversion cases. This fixes the observed #80/82 FADD.S trap, FLW missing boxing, and FADD.D RUP misrounding.
- Native library: 33 passed, 11 pre-existing ignored. Targeted existing Node integration: 19 passed (debugging, ADD reference, jump observation, checkpoint, course model). Independent extraction reproduced both WASM and JS byte-for-byte. Manifest: all 40 pinned assets verified; checkpoint reproducibility verified. Exact case values and tool logs are in [review evidence](review-evidence/fp-stage1-c0d12db/).
- The initial fixture attempt had an unsupported redundant explicit rounding operand on exact widening FCVT.D.S, fixed before qualification. Failed setup is not counted as a passing probe.

## Remaining gates (not waived)

This test uses the actual browser-distributed runtime binary in Node, not an observed real-browser worker replay. Browser replay remains mandatory in the subsequent independent qualification. This stage does not claim full F/D: further opcodes (arithmetic, fused operations, conversions, comparisons, min/max, sign/class), edge/rounding/exception vectors—including expanded FADD.S rounding and FCVT inexact/underflow/overflow—reserved rm and privilege handling, guest FP context/FS policy, hard-float ABI, architectural FP register debugger and integrated exact-head browser/full CI remain open. The separate misaligned LD defect discovered in Workstream B is outside this stage. No FP course unit should be marked supported or propagated on stage 1 alone.

Independent architect review and subsequent integration are required. No self-merge.
