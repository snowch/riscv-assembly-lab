# Chapter I implementation evidence

Acceptance specifications: [#62](https://github.com/snowch/riscv-assembly-lab/issues/62), [#55](https://github.com/snowch/riscv-assembly-lab/issues/55), and opening units 1.1–1.8. This is implementer verification for the independent architect review, not an acceptance decision or measured learner outcome.

The integration branch includes main `65164dd3aed1b932a6ca744f4a6e225bccd03ff1` (including the merged #61 tablet illustration and runner dialog focus fixes). The reproducible first-time journey is `tests/browser/chapter-journey.spec.js`. It uses a fresh browser profile, ordinary Start/Next links, the visible editors and actions, actual GNU assembler/linker, and the real xv6 guest. It never injects program results or sets a hidden execution state.

| Unit | Integrated learner action | Actual observed checks |
| --- | --- | --- |
| 1.1 #41/#51 | Run starter, edit both messages, run again | Each actual output matches the edited message including LF; completion only after `Assembly works!\n` finishes. |
| 1.2 #47 | Step complete program from entry | PC advances by four bytes for each demonstrated instruction; t0=3, t1=4, t2=7; Continue finishes. |
| 1.3 #48 | Step linked instructions | Real object size and ELF64 RISC-V summary; li expands to bytes `b7 12 00 00`, `9b 82 12 00`; t0=4096 then 4097, t1=4097, t2=4098. |
| 1.4 #49 | Pause before write, step across syscall, continue to exit | Actual a0=1, a7=16, a2=15, a1 points to message; return produces exact Hello World text; a7=2 before exit and normal finish. |
| 1.5 #43 | Compare conceptual ADD and actual instruction | Before: 7 and 5. Model reaches 12 without advancing actual PC or filling after column. Actual step writes t2=12. |
| 1.6 #52 | Fold, step real instructions, expand entry | Same full source, PC remains unchanged during expansion, t0=4096 then 4097, t1=5, t2=4102. |
| 1.7 #53 | Begin from blank, write sum, try fresh values, debug planted error | 7+5+9=21 and 1+2+4=7 at actual result pause. Wrong second ADD yields 16; repair single operand and observe 21. Alternative valid complete source emits one additional instruction (li/mv to set input); actual result PC changes from 0x10014 to 0x10018. |
| 1.8 #54 | Download that alternative source, import in a new Playground project, inspect and edit | Import bytes equal actual 1.7 export, label and first exit instruction share a line. Linked disassembly row, highlighted source line and actual PC 0x10018 agree; original values 7,5,9,21 and edited 4,8,3,15. Switch projects and reopen edited source without replacing the lesson. Next goes to existing addition. |

In addition, `program-transfer.spec.js` retains the canonical reference transfer and persistence, duplicate imports, malformed import/cancel, storage-unavailable path and saved-release execution. Its breakpoint checks now derive the PC from actual displayed state and match the current linked disassembly row, without requiring a canonical address. `chapter-navigation.spec.js` verifies all 68 catalogue routes, eight-unit ordering, completion and storage behavior, keyboard Escape, and navigation across a genuine saved offline release. It complements the fine-grained opening-unit regression suites for errors, cancellation, stale results, source export, undo, breakpoint mapping, folding/ELF identity, fresh input cases and offline runs.

## Preview evidence and reproducibility

- [Fresh first-time journey desktop/phone, current responsive result and error matrix, target scope](../review-assets/pr-63/chapter-acceptance/) contains actual browser screenshots. No visual mockup or fabricated result.
- [Canonical navigation](../review-assets/pr-63/canonical-navigation/) has overview and compact menu in both themes at 360, 768, 1024 and 1440 CSS px.
- The committed 128 screenshots include both themes at the four review widths for the chapter overview/menu, each unit result, and the transfer target/import/result/scope views. Detailed Playwright specs capture responsive results at those four widths and both themes, with actual diagram geometry checks and keyboard actions. The complete CI uploads the `.artifacts/` directory; review exact-head artifacts as well as committed local screenshots.

Run:

```sh
npm run build
npm run check:assets
npm test
npx playwright test tests/browser/chapter-journey.spec.js tests/browser/program-transfer.spec.js
npm run test:browser
```

Local checks for this candidate: 271-file release, 32 pinned assets, 72 Node tests and background protocol, 8 desktop/phone integrated journey/transfer tests passed (2 intentional duplicate-responsive/offline skips), and all 27 desktop opening-unit/navigation regression tests passed. The no-Mermaid check includes every generated lesson page.

The independent xv6 host test runs `npm run test:xv6-transfer` with native RISC-V GNU binutils and QEMU. It verifies the reference ELF build/disassembly and actual shell return only: t2 is verified in the browser, not in the host debugger. Record exact-head CI results in PR #63. The RV64GC assembler configuration does not by itself establish execution coverage for every extension. The functional emulator is not cycle-accurate. The optional non-W Pico 2 LED firmware is not build-qualified and has no Chapter I download; [#64](https://github.com/snowch/riscv-assembly-lab/issues/64) tracks the separate approved build and physical evidence. No board is needed.

The architect retains the #55 independent source/learner/visual audit and exact-head merge decision, and post-deploy smoke check. Other three reference experience gates remain binding. Do not claim actual novice learning outcomes from these automated tests.
