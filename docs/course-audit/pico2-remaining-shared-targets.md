# Remaining shared Pico 2 targets — next batch

Baseline after PR #143: 67/118 browser-to-Pico builds, 51 outstanding. Adds twelve scoped builds (23.5% of those outstanding): 79/118 build-qualified after merge; 12 planned, 18 target-limited, 9 host-only. Related to #144. Stack on the target-clarity PR #145; not a replacement for its review or CI.

## Learner and technical review

Each learner keeps one editor. The browser or external Linux target retains its actual core learning objective; the optional Pico activity names its distinct observations. No second board-only editor, guessing which register a learner changes, or simulated board evidence. All added register/memory reports are fixed and inspectable, and edits must invalidate the old binary. Independent learner and technical passes reviewed chapter groups before implementation.

| Unit | Scoped addition |
|---|---|
| 1.8 | Actual current complete assembly project in Playground, fixed t2 report for the sum exercise; fragments/C remain unavailable. |
| 2.5 | Shared ADD modulo XLEN contrast, visible native-only RV64 W instructions. |
| 3.7, 3.8 | Same computation on both targets; compare ADD/LW/branch results only, explicitly no physical datapath or cycle-count proof. |
| 4.3 | Shared STORE_VALUE, actual narrow loads and final 32-bit stores / paired stores; no equivalent LD/LWU/SD instruction claim. |
| 4.4 | Explicit bounded aligned word-load comparison; no deliberate misaligned hardware/fault test. |
| 8.1 | Optional real integer field extraction, one source and retained conceptual binary32 decoder. No native FP claim. |
| 8.6 | Optional explicit fixed-point quantization draft; preserve native FMA task and reference gate. Actual integer sign/remainders, no floating flags. |
| 9.2 | Current external editor builds same visible RV32/RV64 source. Native Zbb only; no fabricated browser CPU run. Scalar draft remains external only. |
| 9.6 | Same external editor, board executes scalar part only; fixed 11-word allocation, real output/guard bytes. Native vector repair remains external. Old Linux-only sources reject the Pico build. |
| 11.1 | Actual linked read-only machine hart ID in Pico branch, no attempts to produce privilege faults. Board hardware read not physically verified. |
| 14.6 | Eight signed32-equivalent existing reference pairs, preserved guards/eight-byte slots. Board SDK stack/USB, not virt raw UART or user loader. |

## Evidence

- All current eligible sources built with actual pinned GNU WASM as/ld and board runtime. Actual ELF32/UF2 family header verified. Independent QEMU RV32 CPU-only shim checks actual reported registers and bytes for the transfer program, arithmetic, datapath comparator, narrow loads and paired stores, bounded alignment cases, binary fields and fixed-point, Zbb, scalar arrays and port statistics. No physical USB/timer/core operation inferred.
- Existing 9.2/9.6 historical source files and exact historical observation hashes retained. Current shared source files use visible branches; independent assembler checks showed native linked .text/.data identical to the original for both supported external routes and 11.1; full ELF debug/source line data differs.
- Eight dual-source 14.6 pairs have new exact source/ELF pins. Verified old ELF hashes against previous pins, linked new actual artifacts and compared .text/.data bytes and addresses, then tested new exact source/linker identity. Independent production browser acceptance passed all eleven references, own exact/import/comment-edit build-only/undo, offline empty case and viewport/theme tests. Current eight board references independently passed actual SDK-linked UF2 and RV32 CPU reporter checks with all guards and full output words. Prior qualification preserved as historical data; no current-source gate weakened.
- Desktop/phone tests passed current external editor downloads and draft invalidation, 11-word scope gate, same Playground editor import/edit build, optional binary32 model+actual run and fixed-point integer result. These are real browser build checks, not physical execution.

## Next infrastructure work

- Independently qualified candidate WASM GCC 15.2 RV32 ILP32 frontend compiled real C for 5.6, 5.7 (including aggregate register ABI), 6.7, 6.8 in Chromium/Node and CPU-only RV32 QEMU tests. Exact current TCC RV32 backend is not sufficient: observed aggregate ABI corruption and 64-bit arithmetic failures. Candidate upstream binary has unresolved corresponding-source/build-script licensing and reproducibility metadata (unversioned emsdk, failed release workflow). Do not redistribute until upstream provenance resolved or independently pinned/reproduced compiler built. Chapter XIII additionally needs SDK headers and qualified library configuration.
- Native pinned SDK multicore compiler/toolchain successfully acquired, scratch Pico SDK 2.3.1 CMake build linking pico_multicore succeeded. Still requires board-specific visible core entry, bounded peer synchronization, independent verification and build integration; one-hart report cannot prove concurrent hardware.
- 11.4/12.6/12.7 need qualified interrupt callback/restore mechanism, not copying QEMU mtvec/device addresses onto Pico. Existing SDK alarm functions are linked; investigate safe bounded real callback rather than fabricated evidence.
- Target-specific F/D, RVV, Sv39/TLB and conceptual hardware models cannot be called native Pico observations. Keep teaching goals intact; provide optional clearly distinct comparison when meaningful, otherwise retain explicit target limitation.
