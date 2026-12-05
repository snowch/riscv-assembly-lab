# Pico 2 chapters 2–6 adaptation brief and review

Scope: the next five chapters, preserving the existing RV64/xv6 lesson, cases, debugger, saved drafts and editor. No separate board example, no automatic instruction rewriting. The learner's current assembly source is assembled as written for the selected target. `LAB_PICO2` is supplied by the board adapter; explicit visible conditional branches distinguish architectural widths. Edits outside them apply to both. Edits inside apply only to the named target.

## Outcomes, prerequisites and fresh observations

| Chapter | Transfer objective and learner evidence | Prerequisite and limit |
|---|---|---|
| 2 Integer assembly | Change operands; predict carry/overflow, four multiplication halves or quotient/remainder. Read the final actual selected RV32 registers. | Bits and signed readings from 2.1–2.2; arithmetic in 2.3. RV32 wraps at 32 bits; native RV64 W results remain a browser activity. Fresh cases in the Pico scope are RV32-legal. |
| 3 Instruction encoding | Transfer the byte-offset copy: inspect the two low/high words and named bytes. | Instruction encodings already introduced; only the browser decoder shows native LD/SD encoding. Board uses LW/SW and different instruction bytes. The model timing/datapath activities are not physical measurements. |
| 4 Memory | Predict changed data, sum and extrema, reversed prefix with preserved guards, record update or bounded copy. Inspect exact arrays, slots and guards at exit. | Addresses, offsets, bounds and alignment. Preserve declared allocations and counts; eight-byte slots retain their stride. Paired word operations move a full eight-byte value; low-word examples explicitly restrict signed/nonnegative results to the supported range. RV64 doubleword extension and fault-behaviour lessons have separate target limits. |
| 5 ABI | Predict changed function results, ninth argument and factorial; observe final stack delta where the program computes it. Implement the library and observe actual output slots and guards. | Calls/return addresses, caller/callee responsibilities, 16-byte stack alignment; return save width differs. No final register report represents historical stack steps. Do not flash the supplied broken return path; both target branches must be repaired. C interoperability needs an actual RV32 compiler and ABI. |
| 6 Assembly/linking | Edit a helper, observe linked result and actual failure for unresolved names; compare target address/results and download the actual board ELF32. | Separate assembly/link stages, symbols, relocations, target scripts. Current assembly files are individually compiled. The edited xv6 linker script is rejected rather than silently used or discarded. Board uses its pinned SDK linker script, respects current relaxation flags, and does not pretend the browser ELF64 inspector shows board ELF32. |

The lesson UI retains one editor, including the existing file picker for projects. The secondary Pico action follows the browser workbench so the first task and live stepping remain unobstructed. Local optional availability details explain unsupported activities. Known draft variants outside the scoped observation contract show an explanatory unavailable message instead of a misleading report. Existing saved code is not automatically migrated.

## Review decisions and evidence

Independent learner/technical reviewers inspected source and live Chromium pages at phone width. Accepted findings:

- Make the target split visible, not an assembler alias that silently changes a learner's instruction. Preserve original RV64 instructions and explicitly name separate target edits. Keep 2.5 and the conceptual and width-specific lessons without a genuine equivalent as target-limited.
- Correct the multiplication exercise's W branch and gate incompatible follow-up drafts. Restrict offset-editing exercise variants to the browser unless both target paths are qualified.
- Fixed data lengths and valid counts prevent a report pretending to discover an arbitrary edited allocation. Scope names the allocations and valid operand/count ranges. The known unrepaired return placeholder is rejected; arbitrary developer edits are not automatically proven correct.
- Memory mutation must not repeat after a reset: execute once and repeat the captured report, including actual guards and both halves of adapted eight-byte swaps and storage. This corrects the original repeat-run behaviour.
- Assembly project builds must snapshot *all* current files/options; do not combine files or hide unresolved symbols. Actual ELF32 and UF2 downloads are invalidated after any source/options edit.
- Do not claim C compiler or editable Pico linker support. Browser TinyCC emits RV64 ELF; board linker startup/flash/RAM requirements differ.

The final 34 changed assembly files produce byte-identical RV64 object files against the previous main commit with the pinned GNU assembler. Technical reviewer independently compared representative RV64 executable bytes, downloaded actual ELF32/UF2 from edited projects, tested missing symbols and edited-script rejection, and inspected the actual relaxed vs unrelaxed call spans. Learner reviewers checked supported draft transitions, render at 390px, and same editor. These are design reviews, not a novice study.

Independent RV32 CPU test: `node tests/fixtures/pico2-chapters-2-6-qemu.mjs` (requires qemu-riscv32). It assembles the actual shared RV32 branches and supplied report adapter; a test-only Linux I/O shim captures the output and exits after the first report. The checked register/memory values are real instructions executed by QEMU; the shim is NOT RP2350 startup, USB or physical hardware evidence. The existing firmware tests separately build actual RP2350 ELF32 and UF2 from all enabled starters and supported authored drafts, including deliberate link failures. Hardware tests and formative human learner tests remain outstanding.

Keep existing browser learning objectives and independent assessment intact. Review the remaining target limitations before future work rather than spreading target-specific workarounds into the first lessons.
