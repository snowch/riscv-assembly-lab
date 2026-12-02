# Chapter IV authored content / technical checkpoint

Workstream B under [#79](https://github.com/snowch/riscv-assembly-lab/issues/79): staged complete sources and actual fixtures from [#73](https://github.com/snowch/riscv-assembly-lab/issues/73) and [#44](https://github.com/snowch/riscv-assembly-lab/issues/44). This is not learner-facing activation or review approval. The integration lane owns generator/catalogue, current chapter navigation and shared workbench. A's accepted common composition must be used. The novel 4.2 memory-reference UX needs separate independent acceptance before propagating its pattern. No legacy route, controller, adapter or migration is introduced in this content-only checkpoint.

## Integration ledger

| Unit | Source and draft stem | Genuine observation / acceptance needs | Reused objectives |
|---|---|---|---|
| 4.1 | addresses-and-values | Real ELF symbols first/second; default before_load and result; two actual LD steps; compare t0/t1/t4 and only call t2/t3 results when reached. No new memory datapath. | memory-bytes |
| 4.2 | load-store-eight-bytes | A=lesson_data from linked ELF; 24 actual data bytes; actual LD and SD steps with immutable before/after snapshots. Exact approved source does not include inspect_result: resolve last checkpoint to first exit instruction (current source line and linked PC immediately after SD), do not add a hidden instruction. Local #44 UX gate. | loads-and-stores |
| 4.3 | memory-widths-and-endian | Actual 32-byte block/scratch/whole/guard with widths; per-step bytes and registers; distinguish written range from changed bytes, and conceptual extension from observations. Reuse only accepted #44. | memory-bytes, load-widths, narrowing-stores, debug-load-width |
| 4.4 | alignment-and-target-behavior | Safe aligned baseline; actual inspect_address and inspect_result. Separate target draft **blocked by incorrect pinned misaligned LD** below; genuine guard fault and bounded repair independently qualified. #44 and target qualification required. | debug-memory-boundary; 11.7 still covers wider protection |
| 4.5 | array-indexing | Linked array; actual loaded addresses for indices, n reads; count, sum and extrema. Empty extrema absent, not zero-valued. | array-addresses, sum-array (also 7.11 later) |
| 4.6 | pointer-reversal | Linked array and guards; two actual cells at before_swap/after_swap, result array and swap count. | pointer traversal and reversal |
| 4.7 | bounded-strings | Source/dest/guard actual byte windows; status/count, explicit NUL, no writes on failure. Status 1 count is scanned bytes, not length. | zero-terminated-strings, stopping-sentinel |
| 4.8 | record-layout | Actual selected address and field offsets; tag, signed four-byte reading, total, padding and unselected bytes. | explicit record layout, padding and array stride |
| 4.9 | array-string-library | Visible complete caller and two routine TODOs are independent starter. Reference only by deliberate reveal. Actual call/return, sum/status/count and dest/guard. | zero-terminated-strings and reusable routines; full ABI next chapter |

Use one current-source editor and adjacent execution row; no hidden wrapper, reporter or setup. Staged JSON prose/case outcomes are predictions, not observations. Implement trace-backed semantic roles only when edited source and linked PC/symbols support them; otherwise show genuine generic debugger and unavailable memory samples. Source changes, cancellation, errors, new builds, reset and finish must not retain stale current-state displays. For #44, calculate conceptual effective address/width from decoded instruction and observed base, distinguish calculation from actual before/after register and byte readings, and verify actual increasing addresses. Reuse A's genuine shell and approved visual contract, not new per-lesson UI.

The lesson_data symbols needed for memory windows are data symbols, not built.symbols (currently text-only). Integration must safely expose actual complete-program ELF data-symbol metadata, bound windows by verified object size / mapped data, and preserve generic fallback for unmappable edits. Do not reinterpret a source declaration as actual bytes. B did not change builder, debugger, runtime or generator. No routes activated, no screenshots yet, no UNIT_READY/READY_FOR_REVIEW. Final integrated full CI, actual browser viewport/action evidence, keyboard/theme accessibility, edit/reset/undo/export/import, independent drafts, cancellation and offline tests remain required. Retire legacy routes when objective mapping completed under #79, not in this branch.

## Actual technical tests

- node --test tests/chapter4-authored-content.test.js tests/chapter4-memory.test.js tests/chapter4-collections.test.js: complete visible source passed into pinned GNU WASM assembler/linker and xv6 runtime. Actual PC and register observations, actual memory via existing debugger primitive, real guest exit. Host shell marker only delimits guest completion, never appears in submitted program.
- RISCV_QEMU=qemu-riscv64 node tests/fixtures/chapter4-qemu.mjs: independent Linux user-mode QEMU, same instruction bodies with disclosed test-only assertions replacing xv6 exit. Never part of learner draft. 78 actual comparisons including QEMU offsets 1,4,7 completing correctly. Not evidence of browser target policy.
- node tests/fixtures/chapter4-alignment-qualification.mjs: required explicit capability qualification; currently fails, separate from safe aligned regressions. Run at integrated gate after runtime fix or architect-approved revised specification. No green-CI waiver or implication that stepping guarantees correct bytes.

### BLOCKED / SPEC_REQUIRED — pinned runtime misaligned LD

Using actual target complete program (visible data 1..24, actual A=0x11000) and changing only offset, pinned runtime reaches inspect_result PC 0x1001c for each case with no usertrap. Observed before-step bytes match declared data; result is actual t2, not reconstructed.

| Offset | Actual low-to-high t2 bytes | Expected for a completed load | Result |
|---:|---|---|---|
| 1 | 02 03 04 05 06 07 08 09 | 02 03 04 05 06 07 08 09 | Correct |
| 4 | 95 a6 b7 c8 00 00 00 00 | 05 06 07 08 09 0a 0b 0c | **Incorrect completion** |
| 7 | 08 09 0a 0b 0c 0d 0e 0f | 08 09 0a 0b 0c 0d 0e 0f | Correct |
| 8 (restored safe baseline) | 09 0a 0b 0c 0d 0e 0f 10 | 09 0a 0b 0c 0d 0e 0f 10 | Correct |

Offset 4 gives 0x00000000c8b7a695 instead of 0x0c0b0a0908070605. QEMU independently returns correct data for offsets 1/4/7. Neither qualified completion nor recorded fault. Do not present this draft or propagate that assertion into UI; C runtime owner and architect must resolve before release. Separate qualification script fails explicitly on incorrect completion and prints actual and expected bytes and real terminal evidence.

### Genuine inaccessible-address fixture

Documented guard-fault layout reproduced with explicit full alignment-and-target-behavior-guard.s source. Extra .data anchor makes RW ELF load segment page-aligned for xv6 loader; visible 64-byte lesson_data section ends exactly at next page boundary. Actual symbol 0x11fc0, end of loadable segment 0x12000; LBU at PC 0x10008 addresses 0x12000. Real guest emits:

    usertrap(): unexpected scause 0x000000000000000d pid=4
    sepc=0x0000000000010008 stval=0x0000000000012000

Same linker and guest guard arrangement is documented in [technical review](../course-technical-review.md). No guessed zero address, injected trap or hidden wrapper. Distinct from misalignment and not generalized to Linux QEMU. Safe aligned cases and repaired mask/bounds cases include actual no-LD traces on rejected inputs.

### Selected-current-main qualification checkpoint (2 December)

C independently retested ordinary in-bounds positive data on the current
selected main f1d2b62a6711dadc10dbded32c6c0250d7c1ef71: 14/14 actual WASM
cold/restored and 6/6 independent QEMU cases; offset 4 now reads
0x0c0b0a0908070605. See [C technical checkpoint](https://github.com/snowch/riscv-assembly-lab/issues/73#issuecomment-7334597117).
This supersedes the earlier normal-data observation for that selected
runtime only. No new runtime choice, no 4.4 learner route activation; the
architect retains disposition. A/B integrated the eight other local review
routes, with B's approved exclusive-count complete-source objective in 4.5.

### Architect disposition 7335274265

[Bounded technical and objective specification](https://github.com/snowch/riscv-assembly-lab/issues/73#issuecomment-7335274265)
clears selected-runtime positive normal-data 4.4 for local integration only.
The previous hold is resolved for the specified baseline/target/repair;
the accessibility activity retains its independent gate. B supplied exact
widened unsigned indexed/aggregate and early-zero complete programs, UTF-8
byte-count case and positive equivalence regressions. The current review
catalogue retains all original canonical and exclusive-count drafts.
No legacy deletion, default activation, runtime choice, final independent
approval or publication is authorized by this interim checkpoint.

### Canonical activation disposition (2 December, 7339860063)

The architect cleared one candidate canonical IV batch, including existing
2.11 early-zero secondary activities and the approved objective mappings.
The normal-data alignment and guarded-repair activity remains complete and
genuine. Its new after-activity bridge explains alignment, object bounds
and accessibility as distinct conditions without claiming an inaccessible
page result. The actual inaccessible-page learner experiment is **relocated
to required #104 unit 11.7**, not dropped or accepted. The separate existing
guard fixture and historical records above remain unchanged; no new fault
experiment is exposed or executed in this activation work.

The ten mapped superseded legacy learner routes are absent from the
canonical candidate; their original source/case records remain technical
corpus fixtures, not alternate active lessons or aliases. See the exact
route ledger for each replacement and the pending required XI objective.
The standalone Playground's superseded sum-array example now points to
the canonical complete array-indexing example. No legacy draft migration
or alias is required. Current normal catalogue I/II/IV is a candidate
against accepted main; III #71 remains the predecessor for coordinated
final restack/navigation. Final independent exact-head review, full CI,
guarded merge and actual published smoke remain mandatory.
