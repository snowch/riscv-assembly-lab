# Historical initial F/D/C qualification (#80 / #82)

**Archive only — not the selected runtime, not current support evidence, not a
new qualification or current execution gate.** The independently accepted
bounded findings of [#82 disposition 7295661382](https://github.com/snowch/riscv-assembly-lab/pull/82#issuecomment-7295661382)
are retained according to [consolidation requirement 7370258106](https://github.com/snowch/riscv-assembly-lab/pull/82#issuecomment-7370258106).

- Historical exact head: `a7022d0fee83f6c2e0685af51de340dca53b8861`; baseline
  `c0d12db6cd4d50792afec82a07ee68488d0087e6`; [historical full CI 46540240681](https://github.com/snowch/riscv-assembly-lab/actions/runs/46540240681).
  The eight historical source bodies were assembled with pinned GNU WASM
  tools; recorded WASM+xv6 outcomes were five matches, two numerical
  mismatches and one unsupported-operation blocker; separate Linux QEMU
  assertion exits were eight successes. This is not QEMU xv6 ABI validation.
- All twelve original changed files are byte-identical at their relative
  paths here (see [path/blob/hash manifest](MANIFEST.md)). No identical blob
  was present anywhere in the checked accepted main tree
  `dc9ec80ba99a2899e52d07faa987cc7ee5fc3651`. The original report, raw evidence,
  checksums, source fixtures and checker remain readable with their relative
  layout intact. No new product/runtime asset, fixture in an active test
  directory, executable CI step, or second execution path is introduced.
- Original reproduction metadata is preserved in the
  [historical report](docs/runtime-fdc-qualification.md), including the
  original environment, pins and checker provenance. Its command pertains
  only to the original historical baseline/head and dependency versions.
  Do not run the archived checker against the current runtime as a support
  or regression gate. The archived checker was not executed during retention;
  its historical results remain unchanged. Current regression authority is the
  existing selected runtime test inventory, independent approvals and final
  exact integrated candidate qualification.
- The archived fixtures are ordinary arithmetic, transfers and mixed-width
  instruction sequences. The historical boundary finding concerns debugger
  listing resolution only; no invalid-address CPU execution is warranted.
  The unsupported arithmetic operation was a numerical implementation
  limitation, not an attack or a current fault-path experiment.

## Eight-case mapping to the selected runtime and bounded pending coverage

The selected runtime foundation [#116 approval 7368062089](https://github.com/snowch/riscv-assembly-lab/pull/116#issuecomment-7368062089)
was independently merged as `dd52c59a933368532e3a2997340e33b4bb4d8770`,
ancestor of main `dc9ec80ba99a2899e52d07faa987cc7ee5fc3651`. Its
[scoped publication acceptance](https://github.com/snowch/riscv-assembly-lab/pull/116#issuecomment-7369108155)
and recorded cumulative [stage 1](../../../runtime-fp-stage1.md),
[stage 3](../../../runtime-fp-stage3-lesson-ops.md) and
[stage 6](../../../runtime-clint-stage6.md) evidence retain genuine
regressions (not an archive replay). Current persistent Node
`tests/fp-representation.test.js` invokes the selected 56-case guest
representation checker; the stage-6 record documents 56/56 guest and
56/56 independent QEMU results plus additional scoped FP and context
checks. See [selected regression blob manifest](SELECTED-MAPPING.md).

| Historical case / outcome | Current selected regression, or bounded pending exact coverage |
| --- | --- |
| Mixed compressed/full length, arithmetic result 10 — matched | Independently accepted bounded [#105](https://github.com/snowch/riscv-assembly-lab/pull/105#issuecomment-7310241659) evidence at `b642e604461758cd22806a26b9cf1f7ea4ea17be` used the earlier #98 artifact, not proof for the later cumulative runtime. The existing #101 local selected-main successor `baf7b1a0d127762674f63bebdb90172a28b5ea96` retains actual ordinary 9.1 source, scoped Node and real packaged UI regressions ([local handoff](https://github.com/snowch/riscv-assembly-lab/pull/101#issuecomment-7370150215)). Its local listing-only boundary check does not run the CPU at a non-start address. Independent final combined C qualification and UX/CI still pending. |
| Single negative move −1.5 — matched | Selected representation checker case `single_move_bfc00000`: exact numerical input, actual FLW/FSW/FMV.X.W, full raw register and stored word, plus boxing. Persistent Node and recorded independent QEMU representation regression. |
| Single positive move +1.5 — matched | Selected `single_move_3fc00000`: identical numerical transfer with actual stored word, sign-extended integer move and full boxed observation. #100 bounded 8.3 local current actual named destination and direct FPR observation also uses +1.5. |
| Double exact add 1.5 + 2.25 = 3.75 — matched | Selected `double_add_exact_after_clear` asserts the exact operands/result, actual FADD.D, FSD/LD and full raw result/flags. Operands are now supplied by explicit IEEE bit transfers rather than the original FLD path; selected independent double transfer cases and #100 8.3 cover FLD separately. |
| Double add 2.5 + (−1.0) = 1.5 — matched | Related selected FADD.D exact/rounding paths and exact 1.5 double transfer cover the operation family and the result representation, but the original numerical pair was not identified in a current selected FADD.D fixture. Retain this exact positive case historically; exact combined-runtime replay of that pair is bounded pending only if required by the architect, not approval inferred from nearby cases. |
| Positive FLW whole-register NaN boxing — mismatch | Selected `single_move_3fc00000` requires whole-register FMV.X.D and FMV.W.X transfer readback of actual boxed bits in addition to the stored low word; #100 8.3 direct FPR and current actual memory observation uses the same positive input. The original FSD of that boxed single as a whole doubleword is not asserted by the cited current positive-transfer case; its exact store-as-whole variant remains historical, not claimed as independently retested. |
| Double halfway explicit RUP — mismatch | Selected `double_add_positive_rup_explicit` covers the exact 1 + 2^-53 operands, expected next representable result, actual FSD/LD and flags. #100 bounded 8.4 double RNE/RUP local reference observes actual differing raw results and NX. |
| Single arithmetic 1.5 + 2.25 — blocked | Selected `single_add_exact` exercises the exact numerical input/result, actual FADD.S, observed stored word, boxed raw result and flags. Input bits supplied directly; selected single transfer regressions cover FLW separately. No re-execution on obsolete runtime or fabricated prior checkpoint. |

The current #100 bounded FP reference is still a separate draft
(`f926d65c1fdc90b916c46fcf041dab3f4ebc93bf`,
[corrected checkpoint 7370640568](https://github.com/snowch/riscv-assembly-lab/pull/100#issuecomment-7370640568)).
It provides ordinary actual 8.3 FLW/FLD/FSW/FSD and 8.4 RNE/RUP direct
FPR, actual named memory and flags on selected main, not broad FP acceptance.
Do not restart that candidate's exact CI for this archive.

The historical source inventory (including lack of raw FPR observation and
guest FP lifecycle support at that time) is not a present-day claim. The
selected foundation retains separately scoped direct FPR and guest lifecycle
regressions and existing evidence. The remaining #84 and VIII/IX chapter
gates, broad ISA/ABI and target qualification, full integrated exact-head
CI, independent review and publication requirements are unchanged.

## Disposition

The historical archive is retained in the already planned #101 integration
lane, pending coordinated review/integration. No new PR, default activation,
new qualification or independent closure is requested. The independent
architect must verify exact archive retention in the eventual **merged**
successor before closing old #82 unmerged and #80 completed; this archive is
not proof that closure criteria have already been met.
