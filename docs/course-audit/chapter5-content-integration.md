# Chapter V authored content / technical checkpoint

Workstream B under [#79](https://github.com/snowch/riscv-assembly-lab/issues/79), [#81](https://github.com/snowch/riscv-assembly-lab/issues/81) and [#45](https://github.com/snowch/riscv-assembly-lab/issues/45). Staged eight specified units, actual complete source bytes, project file manifests and independent exercises, not learner-facing activation. A owns generator/navigation, shared workbench/shell; C owns pinned toolchain/runtime changes. No legacy adapter or compatibility work, no shared-file changes.

## Integration ledger (not an approval)

| Unit | Content stem | Required genuine observation and local gates | Reused objectives |
|---|---|---|---|
| 5.1 | leaf-call | Actual JAL at C, linked add_pair, ra=C+4=after_call, actual JALR return and copy, original sp unchanged. Exact #45 source has no inspect_result label: stop on actual exit instruction after copy, by current linked PC, not hidden code. #45 reference. | calls-and-returns |
| 5.2 | argument-return-convention | Same leaf and separate visible sentinel draft, t3=99 and actual return t2. Stop after t3 copy for sentinel, preserve exact source. | calls-and-returns |
| 5.3 | stack-frame | Actual sp, ra, saved stack bytes at S-8 and 16-byte frame allocation; actual inner/outer PCs and restore. Unknown padding not initialized by source, prior snapshots not live. #45 reference checkpoint required before propagation. | stack-frames |
| 5.4 | nested-call-repair | Faulty nop source and deliberate reference after repair. Actual missing-save misdirection or loop/fault, bounded execution. Distinct caller return PCs, s0/sp preserved. | preserving-return-address |
| 5.5 | stack-arguments-recursion | Actual caller stack argument and recursive frame depth/bytes, base and unwind. inspect_result is after sub as #81 prescribes. Bounded n 0..12. | recursive-progress |
| 5.6 | c-assembly-interoperability | Two explicit projects: start.s + calculate.c + add.s; start.s + add.c. Actual compiler/assembler/link invocation and object/symbol/linked disassembly and PC/argument/return. No invented C source-line mapping. Real toolchain-level support proven; browser project editor and worker still unqualified. | c-return-values, C integer convention and no signed-overflow examples |
| 5.7 | aggregate-layout-abi | Exact amended #81 project has three explicit visible files start.s, record.c, memset.s. Actual pointer record bytes plus compiler layout result, Pair by-value boundary; actual unresolved/resolved support symbol and return. Browser project UI gate remains. | c-memory/aggregate layout and C integer widths |
| 5.8 | stats-library | Explicit start.s and stats.s independent TODO; deliberate reference, no default hidden solution. Both call sites, actual arrays/output/guard bytes, real bounded access PCs, modular sum, empty flags and preserved s0–s11/sp in separate visible independent test caller. Actual multiple assembly objects linked. Browser project editor unqualified. | functions and independent library practice |

Retirement must not lose objectives. The existing inventory additionally maps C decisions, checked addition and broader C integer-width/overflow distinctions to Chapter V; the architect should explicitly confirm residual objectives and their canonical replacements before any removal. This draft does not delete old routes or claim coverage of unimplemented additional examples.

Actual linked code PCs, data/stack samples and paused GPR values drive observations. Current shell/worker must support task-relevant pauses including genuine returns, only annotate when current source and emitted instruction agree, and label earlier snapshots separately; after edits, cancellation, errors, reset, completion and new build, stale current-state must clear. Never display a guessed physical stack frame, return value or generated compiler prologue. Respect #45 independent novel stack UX gate and #78 accepted common composition.

## Explicit projects: technical-only actual capability

The test fixture supplies every source file explicitly. The pinned TinyCC adapter uses compile_program with [-c, -nostdinc, -fno-common, filename], standalone GNU as uses -march=rv64gc -mabi=lp64d -mno-relax -g <file> -o object.o, actual existing buildProgram assembles start.s and invokes GNU ld with --no-relax --require-defined=_start -T user.ld hello.o plus actual separately compiled/assembled objects. No generated caller or reporter. The actual ELF objects are RISC-V ELF64, actual linked symbols and execution observed. No claim of qualification of all ABI cases, LP64D floating-point state, multi-object learner controller, full C toolchain or source-level C debugger.

The runtime project worker currently supports a single editable program or a C fragment compiled into one supplied object. Integration needs explicit project identity, all files visible/editable and exact export/import, actual per-file diagnostics, actual multiple-object build/cancel capability and linked code/debugger truth. Coordinate with A/C. Keep learner files literal; do not silently add or replace object code.

## 5.7 resolved authored specification — explicit freestanding support

The historical two-file source failed under pinned GNU ld because compiler-generated code referenced memset:

    record.o: in function 'pair_shift':
    record.c:(.text+0xdc): undefined reference to 'memset'

Architect [SPEC_READY amendment](https://github.com/snowch/riscv-assembly-lab/issues/81#issuecomment-7296737679) chooses the third visible editable/exported project file **memset.s**. The approved file implements the specified byte loop, leaves the original pointer in a0, and uses caller-saved t0, a1, a2 only. Do not silently inject support, replace the specified C or imply all compilers require this helper. Both worked and erroneous exercise use the same explicit third file; main objective remains pointer/aggregate ABI. A deliberately omitted two-file case is retained only as a reproducible technical linker diagnostic, not required learner exercise.

The exact approved project now builds and executes: actual record.o undefined memset, memset.o definition, actual linked memset entry/return, Pair entry a0/a1 and return a0/a1, actual Record bytes and layout return. Starter s1=95,s2=160408,s3=4,s4=8 and all five fresh input cases pass. Faulty exercise produces its actual different result. Independent support-call fixture tests count 0,1,3 with low-byte argument 0x1a5 writing only 0xa5, untouched 0xcc guards, original destination return, stack pointer and all s0–s11 canaries. This is a bounded ABI regression, not a general libc certification. Actual test-side export/import manifests include every visible file and matching source hashes for worked and exercise projects. Actual browser project execution/export/import and independent project UX gate still outstanding.

Exact three-file pinned qualification: node tests/fixtures/chapter5-aggregate-qualification.mjs

## Evidence commands

- node --test tests/chapter5-authored-content.test.js tests/chapter5-call-stack.test.js tests/chapter5-projects.test.js — actual GNU and pinned xv6 execution, actual PC/ra/sp/stack bytes, actual multi-object compiler/link boundary, #81 fresh cases and separate explicit ABI test caller. The authored exercise rows are predictions. Host shell marker delimits guest exit only and never appears in submitted source.
- RISCV_QEMU=qemu-riscv64 node tests/fixtures/chapter5-qemu.mjs — independent Linux user-mode QEMU with same compiled/assembled teaching bodies, test-only explicit Linux assertions replacing only xv6 exit. 49 comparisons including exact three-file aggregate starter/fresh/erroneous exercise and three explicit support ABI caller cases. Not learner-facing.
- node tests/fixtures/chapter5-aggregate-qualification.mjs — exact amended three-file aggregate gate; requires successful actual pinned guest checkpoint.
- npm run build:course — current 82 existing routes, no generated-file changes.

No learner routes activated, no viewport/keyboard/browser action evidence yet. Integrate canonical navigation and all projects after reference/technical gates; apply approved common shell, actual task-focused controls, browser mobile/desktop both themes, actual run/call/return or error evidence, accessibility, current drafts/reset/undo/export/import/offline/cancellation. Final integrated full CI and exact-head independent architect review/guarded merge and published smoke mandatory. No UNIT_READY/READY_FOR_REVIEW claim.

## Subsequent approved single-file local integration

Bounded #45 reference at exact 84e7ebb independently approved and hosted green. Local-only 5.1–5.5, including explicit JAL 5.4 worked/repair and actual observed s0/ra slots and ninth argument/recursive frame annotations; no new default route. See local reference and exact PR evidence. Isolated multi-object production Session build preparation exists separately; it is not learner-facing multi-file UX acceptance.
