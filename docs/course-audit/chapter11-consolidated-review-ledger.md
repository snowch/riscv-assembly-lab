# Chapter XI coordinated positive/classification review ledger

Binding [#104 SPEC_READY 7388747306](https://github.com/snowch/riscv-assembly-lab/issues/104#issuecomment-7388747306) replaces specific hands-on demonstrations, not the learning objectives. Nine local opt-in slots on the existing #107 successor, no canonical activation. A single accepted-X/current-main restack and independent final exact-head CI/review remain. No new privilege, fault, protection, arbitrary address or hardware qualification.

| Unit | Learner activity in this isolated candidate | Scope and provenance |
|---|---|---|
| 11.1 | Privilege/CSR conceptual read-only category table and classification answer; genuine ordinary repaired user arithmetic result/edits. | Current actual t2 only; no actual privilege/CSR reading or forbidden CSR execution. Historical authored diagnostic files retained separately, not exposed in this activity. |
| 11.2 | Actual entry PC, stack pointer and marker; paired stack edit/restore. | Current register/marker evidence in [entry reference](chapter11-elf-stack-reference.md). Recorded historical argc/argv and mapped flags separate from current and from declared ELF flags; accepted #127 exact abb0c528…; actual selected-runtime mapped permission/argument API unavailable. |
| 11.3 | Ordinary visible write/return and current user count/decoded stdout. | [User write reference](chapter11-user-write-reference.md); historical accepted #126 b22b3c84… user-trap/return observation separately labelled. Current raw terminal byte stream and intermediate kernel trace not exposed; no fabricated raw or kernel observation. |
| 11.4 | Same normal ECALL source/controller, actual normal return; classification of synchronous/asynchronous events and saved PC versus fault address. | Historical accepted timer example #125 796ffe5c… and current ordinary write separate. No executed deliberate illegal or inaccessible-address demonstration. |
| 11.5 | Actual user parent/child checkpoints, bounded ordinary process exercise. | [Process reference](chapter11-process-checkpoints-local.md); fixed historical timer→peer→resume with exact provenance, not current scheduling or measured timing. Blocking sleep/wait does not prove preemption. |
| 11.6 | Fixed positive worked/start/end Sv39 arithmetic with model controls and prediction. | [Sv39 reference](chapter11-sv39-positive-reference.md); no actual access/mapping or fault/permission test. |
| 11.7 | Read-only hypothetical V/R/W/X/U table, fresh classification question; genuine ordinary five-element array from approved Chapter IV normal data (blob 23b8e605b51db647e9017da3ff30b7cc01dc7fd4 at main fef3d9172e1a57e43826a1d440077c0b72b1dddc; exact copied source `content/chapter-11/ordinary-array-load.s`). | Current actual a3 address and a4 value only, no mapped page/PTE claim. The relocated 4.4 guard experiment and original 11.7 deliberate guard access now teach conceptual boundary/protection classification, not executed protection testing, per 7388747306. No hardware enforcement claim. |
| 11.8 | Fixed conceptual translation-cache timeline and local model invalidation. | [TLB reference](chapter11-tlb-reference.md); accepted pure module retained exactly, no actual privileged instruction or hardware counters. |
| 11.9 | Ordinary ASCII conversion and actual co-primary byte/count checkpoint. | [ASCII reference](chapter11-ascii-output-reference.md); decoded terminal separate from raw memory. Raw completion limitation on old runtime remains for disposition on selected current runtime. |

## Historical reference provenance
Positive excerpts are retained in `docs/review-evidence/chapter11-recorded-positive-local/`. Authoritative full raw records and original tests remain at their exact evidence PR heads (not closed/merged here): [#125 timer](https://github.com/snowch/riscv-assembly-lab/tree/796ffe5c468a7c917586f07bf4e998902739a302/docs/review-evidence/chapter11-timer-preemption), [#126 ECALL](https://github.com/snowch/riscv-assembly-lab/tree/b22b3c84b3984139fa12a310b5d65128be0a1c19/docs/review-evidence/chapter11-ecall-trace), [#127 ELF/stack](https://github.com/snowch/riscv-assembly-lab/tree/abb0c528268481732cf93d182c635edde2f23a00/docs/review-evidence/chapter11-elf-stack). The excerpts are exact original starter/cold lines 1–14, 1–2 and 1–6 respectively; the curated presentation is mechanically checked against those excerpts. Independent historical technical acceptance [7334272282](https://github.com/snowch/riscv-assembly-lab/pull/125#issuecomment-7334272282), [7337426730](https://github.com/snowch/riscv-assembly-lab/pull/126#issuecomment-7337426730), [7337439567](https://github.com/snowch/riscv-assembly-lab/pull/127#issuecomment-7337439567), and pure TLB/ASCII [7330922062](https://github.com/snowch/riscv-assembly-lab/pull/107#issuecomment-7330922062) is scoped, not final chapter/actual current runtime approval. The original evidence PRs should not be closed until independent architect verifies needed coverage/raw records are retained.

## Reproduction
```sh
node tools/build-course.js --review-chapter-xi
node tools/build-site.mjs
CHROMIUM_PATH=/usr/bin/chromium XI_EVIDENCE=/tmp/xi-classification \
  npx playwright test --config=.playwright-xi-classification.config.js
node tools/build-course.js
node --test tests/chapter11-positive-classification.test.js tests/chapter-navigation.test.js
```
Default restores previous 82 lessons; aggregate local-only review includes nine XI slots in order, 91 lessons total. Current exact-hosted CI and canonical clean-break route retirement need accepted X/current main restack; no superseded public routes are closed here. Existing source, prior scoped evidence and remaining learning slots retained. No actual fault/privilege/unsafe operation performed.
