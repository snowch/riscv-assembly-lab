# Chapter VIII authored FP checkpoint, held runtime activation

Workstream B under [#97](https://github.com/snowch/riscv-assembly-lab/issues/97), [#79](https://github.com/snowch/riscv-assembly-lab/issues/79). The conceptual units 8.1/8.2 contain exact binary fields, signed zeros/subnormals, NaN class and exact midpoint rules; they intentionally have no assembly or CPU Run. Executable 8.3–8.6 carry complete explicit source and faulty/repaired/rounding/exception/ABI drafts and raw expected case inputs, no hidden wrapper.

| Unit | Scope and genuine gate |
|---|---|
| 8.1 | Binary32 exact BigInt coefficient/power, sign, NaN/inf class. Compact model only; no UI activated. |
| 8.2 | Binary64 and exact halfway selection, RNE/RMM/directed modes, integer representability. Model only. |
| 8.3 | Exact FLW/FLD/FSW/FSD, explicit fmv.x.d cross-check, guards; direct actual FPR/memory reads and current browser reference remain required. |
| 8.4 | S and D halfway, negative S, S/D divide, S fused comparison, D conversion/class/compare and sticky flags all explicit complete test sources. Actual current browser FPR/CSR and relevant operation/rounding/trap qualification #84; no claim general F/D. |
| 8.5 | Exact specified hard-float assembly caller/callee and missing restore exercise, actual independent QEMU raw results and ABI ELF flag, separately disclosed stack-balance caller test. **SPEC_REQUIRED context subactivity**: no invented syscall or source; C #84 must establish actual supported two-process lifecycle/switch/save/restore incl FPR/frm/fflags, then architect approves exact source. Do not claim C hard-float compiler support. |
| 8.6 | Complete calibration TODO, deliberate reference and separate multiply/add contrast, fresh exact raw input/expected outputs/flags; optional blank attempt. Actual current browser FMA/flags/FPR gate. |

Pinned main GNU assembler/linker can build these exact texts, producing actual ELF LP64D flag. This is not current emulator support. Independent QEMU Linux tests replace only explicit xv6 exit with disclosed test-only assertions; same actual instruction bodies, 36 cases including memory checks and boxing, divide/flags, rounding/compare/convert/class, call outputs and ABI ELF, fused/NaN and wrong drafts. QEMU is independent functional evidence, not the browser CPU, direct FPR API or guest context proof. Do not execute unqualified Chapter VIII learner activity on current pinned main. C combined #98 and further #84 operations/context reviews precede actual product/runtime requalification. No hidden assertion or support code in learner source.

Model expectations use exact integer coefficients and powers; decimal approximation never the input. IEEE 754-2019 and RISC-V unprivileged specification 20240411 F/D 2.2, psABI LP64D references in authored configs. Treat historical observation/build identity honestly after edits, errors, stop/reset. New independent 8.3/8.4 FPR/rounding reference gate, compact controls/actual live result, true current raw FPR/CSR/bytes, no inferred physical state, source/export/replay/cancel/offline/theme/viewport/accessibility remain. A owns all shared/generator/UI integration; no route activation, no final CI/approval/merge.

Commands: node --test tests/chapter8-authored-content.test.js tests/chapter8-model.test.js (assembly/model only); RISCV_QEMU=qemu-riscv64 node tests/fixtures/chapter8-qemu.mjs (independent actual results).

**Superseding integration**: the scoped selected-runtime qualification,
8.3/8.4 reference approval and 8.5 exact context SPEC_READY have since
resolved the historical local-only hold. See [canonical integrated
candidate](chapter8-process-context.md). Exact integrated independent
acceptance, CI and published checks remain mandatory.
