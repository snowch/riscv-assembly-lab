# Chapter II objective-completion authored checkpoint

Binding architect [#76 comment 7301037872](https://github.com/snowch/riscv-assembly-lab/issues/76#issuecomment-7301037872), current main 6524add. Seven full explicit xv6 teaching programs for compact existing-unit follow-ups; no new routes, generator/controller edits, activation, storage adapter, legacy deletion or independent UX invention. The original worked/exercise programs remain unchanged. The source files and case manifest are staged for coordinated existing-draft/project integration after #94 local/integrated acceptance; if multiple follow-ups cannot use the approved draft mechanism, request architect design decision, do not make a new UI pattern.

| Canonical unit | Full visible program | Old objective |
|---|---|---|
| 2.3 | direct-negation.s | zero-register |
| 2.7 | packed-field.s | logical-shifts |
| 2.9 | priority-conditions.s | branch-paths |
| 2.9 | unsigned-maximum.s | choosing-maximum |
| 2.12 | product-accumulation.s | products |
| 2.13 | guarded-scaling.s | safe-scaling |
| 2.11 (retrieve 2.7 shift) | countdown-halving.s | counting-down |

All 48 approved and retained distinct input cases, full visible source with LI registers and inspect_result/exit. Old priority result labels explicitly remap per architect (empty=0, below=1, otherwise=2); countdown uses preserved inputs and t3 remaining zero. Every original old challenge case checked against mapped exact input/result in a dedicated test. Guarded scaling t3 is not observed when divisor is zero; bounded uint32 contract explicit. Eight faulty alternatives are complete visible sources, including technical-only inverted countdown entry guard (only nonzero finite wrong case tested) for the required negative/repair regression; no new learner-facing curriculum claim. Faulty scaling width and no-guard are separate alternatives.

Actual commands:
- `node --test tests/followup-objectives.test.js` — actual pinned GNU WASM as/ld with complete edited source equality, actual linked inspect_result PC, registers and normal xv6 return, including wrong outcomes and repaired actual results; no hidden injected output.
- `RISCV_NATIVE_PREFIX=riscv64-linux-gnu- RISCV_QEMU=qemu-riscv64 python tests/fixtures/followup-objectives-qemu.py` — independent GNU/QEMU Linux-user comparison, test-only explicit assertions replace only visible xv6 exit epilogue. Never part of learner files or browser source. 48 correct, 8 expected wrong, 8 repaired. Full raw output in review evidence.
- Remaining actual browser primary action/adjacent result, exact source export/import, compact narrow viewport, common draft integration, full hosted/integrated acceptance and objective disposition/retirement gates. Do not delete old routes or cases at authored checkpoint. IV4.5 and V5.1 separate B content claims.

## Existing-draft preview and faulty edits

Draft [#118](https://github.com/snowch/riscv-assembly-lab/pull/118) exposes the seven complete files through the existing named draft controls. Open the hint in a follow-up section for the specified input, faulty instruction edit and restoration. The countdown inversion remains a test fixture. Both guarded-scaling faults have separate browser checks.

With the scaling starter and a zero divisor, the linked result pause shows `t2 = 0`. The detail row explains that the branch skips the writes to `t3`. A changed program keeps the generic register readings. Removing the branch for inputs 17 and 0 exposes actual `t3 = 1700` and the ISA division result `0xffffffffffffffff`. The test rebuilds the repaired source and checks the application’s zero-divisor policy again.

The browser suite also saves the release, disconnects the context, runs the guarded case, downloads the exact edited source, and imports and executes those bytes in the independent Playground. The remaining local UX and integrated review gates apply before any objective retirement.
