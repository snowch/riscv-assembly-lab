# Chapter VII authored traces and conceptual fixture checkpoint

Workstream B under [#79](https://github.com/snowch/riscv-assembly-lab/issues/79), [#91](https://github.com/snowch/riscv-assembly-lab/issues/91) and its binding [clarification](https://github.com/snowch/riscv-assembly-lab/issues/91#issuecomment-7296823978). All eleven ordered unit configs, complete actual sources for seven executable units including faulty/reference integrated example, four pure-model units with no code/CPU Run. This is not a learner-facing model implementation or reference approval. A owns current workbench/generator/catalogue integration and C runtime; no shared paths changed.

## Integration ledger

| Unit | Content stem | Genuine actual evidence and separately conceptual model |
|---|---|---|
| 7.1 | clock-latency-throughput | Four actual body instructions, t2=13 or 10 after edit, separate assumed CPI/frequency model, zero/invalid cases. No emulator elapsed time. |
| 7.2 | five-stage-pipeline | Actual four independent arithmetic instructions/checkpoint, then independent five-stage grid arithmetic. **Local novel pipeline UX gate before reuse.** |
| 7.3 | data-hazards-forwarding | Actual linked LD bytes and register values after each body instruction only; separate model exact IF/ID hold ranges with/without forwarding; corrected clarification 8 vs 11 cycles. Source edits changing dependencies invalidate predefined trace mapping. |
| 7.4 | control-hazards-flush | Actual branch target/fall-through trace; static prediction conceptual penalty only, no observed wrong-path commit. Restrict positive loop count. |
| 7.5 | branch-prediction-model | Pure conceptual predictor model, bounded T/N outcomes, no CPU Run; explicit cold states, prediction before outcome and exact reset/prefix replay. |
| 7.6 | memory-hierarchy-locality | Pure unlimited-lines illustrative offset model, no CPU Run or physical addresses, no eviction/timing. |
| 7.7 | cache-mapping-lru | Pure direct/two-way exact LRU model, corrected five direct misses fresh row. **Local novel cache UX gate before reuse.** |
| 7.8 | cache-write-policies | Pure cold direct cache and three policies; count fills vs memory-write transactions, no implicit final flush. |
| 7.9 | sequential-strided-arrays | Actual LD addresses relative to linked A and actual sums for 8/16/32-byte strides; explicitly normalize and feed observed offsets into separate model. |
| 7.10 | superscalar-renaming-ooo | Actual functional arithmetic; separate conceptual schedule/width/rename models, never infer actual OoO issue/retirement or physical registers. |
| 7.11 | integrated-performance-comparison | Actual faulty SUB, deliberate repaired reference, real 20 body steps, 4 LDs and TTTN. Separate additive model estimate with explicit assumptions, fresh trace edits, correct sample totals and no timing claim. |

The current runtime is functional, not cycle-accurate. Label conceptual section **Conceptual model — not measured CPU timing** and actual section **Actual execution**. Do not turn emulator instruction step counters or wall-clock duration into measured physical pipeline/cache/CPI. Test-only functions in tests/fixtures/chapter7-model.js independently calculate fixture expectations and are not production renderer/controller changes. They verify ideal and RAW pipeline schedule (including architect IF hold clarification), predictors, exact cache LRU/write traffic, issue/dependency/rename and integrated additive costs, deterministic snapshots/prefix replay and changed input. Production controls must be reviewed independently.

Use approved compact common shell, local 7.2 and 7.7 reference acceptance before propagation. At 360px concise task and compact Previous/Next/Reset + configuration choice, current row/stage/result immediately below; local horizontal scrolling only if needed. Full history secondary. Keyboard accessible, actual source/build/trace identity separate from model; explicit action after genuine capture, stale/historical on edits and reset. Previous/reset restore only conceptual state, not real CPU execution. No fake code or Run on pure-model units. Do not infer physical placement, speculative state or observed hardware time. Actual rendered UX, real browser trace capture and stale/nonmutation/step/back/replay/reset/cancel/viewport/theme evidence still mandatory, as well as current draft/import/export/offline and exact integrated review/full CI.

The actual fixture tests use complete literal approved source bytes, actual pinned GNU assembler/linker, real xv6 WASM runtime, actual PC stepping, real registers, linked addresses and actual memory samples. Explicit trace normalization on 7.9/7.11 is fed to the independent model only after real capture in the test. Independent QEMU compares functional results with disclosed Linux-specific test-only assertions replacing only the visible xv6 exit. No hardware timing claim in either target. No injected learner code/reporters.

Evidence commands:
- node --test tests/chapter7-authored-content.test.js tests/chapter7-model-fixtures.test.js tests/chapter7-actual-traces.test.js
- RISCV_QEMU=qemu-riscv64 node tests/fixtures/chapter7-qemu.mjs
- npm run build:course (no existing route changes)

No legacy routes removed; coordinate objective mapping and actual chapter integration with catalogue owner. No learner-facing route activation, novel model propagation, UNIT_READY/READY_FOR_REVIEW or merge.

## A local 7.2 / 7.7 reference checkpoint
The architect's [precise local specification](https://github.com/snowch/riscv-assembly-lab/pull/95#issuecomment-7318108227) authorizes these two references only. On the existing #95 branch, the ordinary canonical 82-route catalogue remains byte-identical to accepted main: the two generated preview routes require explicit `--review-performance`. The same navigation generator is used for the temporary review group, with unit IDs 7.2 and 7.7. Running the ordinary generator removes only directories marked as this local preview. No new route is published, no other performance lesson is activated, and no broader novel UX approval is assumed.

7.2 uses the existing complete-source Run to result workbench with the current-source actual observation at the linked `inspect_result` breakpoint; the complete source is expanded, with no alternate hidden program. The independent ideal pipeline model has its own count and cycle controls, clear conceptual timing label, current stage cells and completed counter. Previous and Reset recompute conceptual state only; selection never changes or executes the actual source. Actual observations clear rather than presenting stale or terminal registers. 7.7 is a pure model with no editor, Run or worker for that lesson. The two cold configurations consume the same address list; the current computed mapping, outcome, ordered tags and eviction are displayed immediately after Next. Full model history is secondary. Previous restores the whole prefix state and Reset empties it; the two-way and direct fresh results are independently calculated, not emulator timing.

Reproduce the local review build and targeted browser checks from repository root:
```sh
node tools/build-course.js --review-performance
node tools/build-site.mjs
CHAPTER7_VIEWPORT_MATRIX=1 CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config=.playwright-performance-reference.config.js --workers=1 --project=desktop
npm run build:course # removes marked local preview and restores the ordinary catalogue
node --test tests/performance-reference-model.test.js tests/chapter7-model-fixtures.test.js tests/chapter7-authored-content.test.js tests/chapter7-actual-traces.test.js
```
The production conceptual snapshots are compared to the independently authored fixture implementation for every prefix/cycle. The local browser suite covers model stages, exact LRU reversals, fresh inputs, actual current-source run and edited values, source/worker nonmutation, stale/stop, draft/undo, exact export/import, saved-release offline, keyboard and eight viewport/theme profiles. Retain independent local UX review on both references before any reuse, the whole VII integrated chapter acceptance/CI/published smoke, and actual later trace-to-model integration (not claimed here). Actual proof is linked from the exact PR review handoff.

## Post-reference-approval nonconflicting model implementation

Independent 7.2/7.7 approval [7362441617](https://github.com/snowch/riscv-assembly-lab/pull/95#issuecomment-7362441617) and VI merge coordination [7364708261](https://github.com/snowch/riscv-assembly-lab/pull/93#issuecomment-7364708261) permit this bounded reuse. The 7.7 reference now shows the exact block/set/tag prediction prerequisites **before** Next, distinguishes Next address from Last access, and expands LRU/MRU. Narrow-screen cache-only layout retains current result/eviction beside the control; it does not alter shared lesson chrome.

All remaining specified conceptual calculations now have production, DOM-independent functions in `site/course/performance-model.js` checked against the separate test-only oracle. They never obtain the actual worker or interpret an arbitrary edited program:

- 7.1 `clockEstimate(count,cpi,ghz)`: assumed cycles/ns/IPC/Ginst/s, finite positive inputs; zero count has undefined IPC/throughput.
- 7.3 `hazardSchedule(operations,forwarding)` and `hazardCycle(operations,forwarding,cycle)`: explicit `{type:"alu"|"ld",src:[registerNames],dest:registerName}` descriptors from the approved dependency example/mapped trace. Full IF/ID holds, precise producer readiness, current stalled ID dependencies, cycle total and completed count. No speculation about changed authored dependencies.
- 7.4 `staticBranchEstimate(outcomes,prediction)`: specified two-cycle penalty per static T/N mismatch from explicitly supplied outcomes.
- 7.5, 7.6, 7.8 `predictorSnapshot(outcomes,bits,step)`, `lineLocalitySnapshot(addresses,line,step)`, `writePolicySnapshot(accesses,policy,step)`: cold and deterministic prefix snapshots. The write model accepts aligned eight-byte `["R"|"W",address]` accesses, counts fills and memory write transactions, and never implicitly flushes. Production pure-model markup and controls for these three now reuse the accepted Previous/Next/Reset controls. The local component tests exercise actual markup and controller, not a canonical page or shared-shell acceptance.
- 7.9 `observedStrideModel(offsets,line)` accepts only the four specified normalized offsets from a real captured trace; 7.11 `integratedEstimate({count,offsets,branches},forwarding,line)` requires 20 instructions, supported four-load offsets and TTTN, refusing other trace shapes rather than inventing a predefined one. Model settings don't create or change actual state.
- 7.10 `issueSchedule(operations,outOfOrder,width)` accepts teaching operations `{latency,deps:[earlier indexes]}`; `renameRegisters(operations)` uses abstract labels only (`{src:[register names],dest:registerName|null}`). No architectural retirement or physical register claim.

A next integrates pure sections through `purePerformanceMarkup(lesson)` and existing `mountPerformanceReference()`; actual executable units still need the shared current-source workbench, actual capture/build identity, explicit trace-to-model action and staleness integration. The existing 7.7 completion page is intentionally unchanged here; the common route integration must bind each new lesson's actual completion ID. All authored .s files, shared generator/catalogue/workbench, runtime/assets and default route activation are unchanged. Remaining executable UI rendering and real trace binding, actual current-base viewport/action/offline/regressions, full exact-head CI, independent integrated review, guarded merge and published smoke remain mandatory. No additional reference approval or publication asserted.
