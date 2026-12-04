# Final clean-break test route migration (#76)

Baseline: independently merged Chapter XIV `2e6347f0ef7f8bfb9b990dfe7082b0c8722f7734`.
Authorization: [#76 SPEC_READY](https://github.com/snowch/riscv-assembly-lab/issues/76#issuecomment-7406513070).
This table preserves test identities/titles for regression tracking. A title referring
to a retired UI describes its prior test identity, not the current UI. No test is
skipped to accommodate the clean break. Earlier fragment-only UI assertions
(storage migration, reporter snapshots, challenge batch checker, miniature geometry)
cannot be asserted on a removed route. Their surviving objective/current behavior
and retained technical checks are explicitly mapped below. The 60 old authored
lessons and technical cases remain outside the live catalogue.

| Original test(s) | Current test path and retained behavior | Retired-only assertions / corroborating coverage |
| --- | --- | --- |
| `chapter-navigation.test.js`, `chapter-navigation.spec.js`, `chapter13-host-reference.spec.js` | Ordered 118 unique canonical lessons, required 109/optional 9, 14 chapter groups, completion state, same accessible navigation, offline all routes incl the final XIV end and optional guide/Playground | No legacy group, next legacy page or alias; historical corpus 60/60 |
| `addition.spec.js` – errors/report | 2.3 linked complete program; actual diagnostic line, missing linked result clears actual observation | Hidden fragment report removed; current result is linked checkpoint |
| `clarity-feedback.spec.js` | 2.8 real fresh compare, changed source, no stale output; VIII conceptual prediction clearing distinct; existing XI ordinary positive distinction | Old inline fragment prediction is not attached to canonical run; no faux predictions |
| `counter-wrap.spec.js` – independent directions, copied native context, 320px controls, storage | 2.3/2.4 editable ADD/SUB carry/elapsed with distinct current drafts, positive wrap arithmetic, project copy, current restore/undo, both themes and narrow keyboard-operable action row | Obsolete 4-bit miniature, its 44px-specific controls, and v1→v2 storage migration excluded from UI; the accepted canonical keyboard-operable action row uses its existing 40px minimum and still has no narrow overflow; historical 32 actual instruction and pure-model checks in `counter-wrap.test.js` retained. No compatibility requirement |
| `elapsed-flow.spec.js` | 2.4 elapsed complete source: 16,13,0,6 modulo differences; actual t2 at linked checkpoint | Old lesson route/report removed; current elapsed assumption retained in content |
| `course.spec.js` – all legacy views | All 28 remaining old routes HTTP 404; representative mapped canonical routes in both themes, real catalogue plus existing full canonical offline journey | Legacy fragment hidden complete-source panel not applicable; current complete source covered by production reference suites |
| `course.spec.js` – step, challenge feedback & case inspection | 2.3 actual step, wrong exercise/repair, stop/continue, stale result clear and separate example | Legacy batch check/hint/reporter UI removed; old cases preserved by technical corpus and current canonical activity suites |
| `course.spec.js` – completion/draft navigation | 2.3 edits and completion, home Chapter II menu, distinct 2.8 and Hello World | Legacy module link, old general fragment reading drawer removed |
| `course.spec.js` – minus-sign prediction | 2.7 actual signed -5 and complete hex reading | Legacy prediction text-input normalization retired, conceptual model predictions retained |
| `course.spec.js` – fixture lock and restore | 2.3 paused actual register, restore ends pause, explicit practice switch and independent source | Injected fragment fixture controls retired; complete literal source defines inputs |
| `course.spec.js` – bare-metal export and transfer | 12.1 typed current boot edited source + current artifact, optional ordinary external reading archive with exact source/linker, canonical Pico technical archive link | Old arbitrary browser bare-metal trip route not retained. Baseline archived calculation remains a technical fixture, threshold task explicitly external |
| `debugging.spec.js` and `editor-workbench.spec.js` | Standalone approved Playground fragment for general source breakpoints, visible editor, resize/fullscreen and real register reporting. 2.3 actual complete exercise lifecycle; canonical stack/memory tests unchanged | Legacy route used only for generic workbench; batch checker removed |
| `lesson-navigation.spec.js` | 2.3 resource disclosure does not alter paused PC or source; existing canonical menu/ref tests unchanged | No second hidden complete listing/prediction form in canonical workbench |
| `optional-exercise.spec.js` | 2.3 independent complete example/practice drafts across reload, restore/undo, assembly diagnostic vs actual numerical mismatch, pause preserved until explicit switch, stable per-draft editor height under the accepted source-adaptive 220–360px canonical clamp (replaces equal-height-across-different-length fragment), exact visible toolbar position and adjacent action row; both native and fallback modal fullscreen preserve position/focus through the current activity switch | Legacy batch-case/result/reference buttons retired; no hidden reporter or case fixture |
| `playground.spec.js` – exercise copy | 2.3 current complete exercise copied, source-owned values, explicit breakpoint actual result, edits independent and return to exercise | Old injected case inputs replaced by complete selected draft; generic standalone fragments/C remain supported |
| `shared-course.spec.js`, `update-course.spec.js` | Real edited Hello World console output and current source, runner prep/reuse, saved/restarted offline package, independent 2.8 unvisited draft/run, storage update veto | Fragment prediction/report persistence replaced by genuine authored output, no stale machine state |
| `transfer-guide.spec.js` | Optional Arm conceptual guide and actual 2.4 carry, 2.5 sign extension, 2.8 signed/unsigned comparison; original draft kept | No Arm execution or live old route; historical RISC-V caller actual technical regression retained in `transfer-guide.test.js` |
| `unified-workspace.spec.js` | 2.3 complete-program copy/return and independent exercise, actual standalone C result, shared tools; standalone supported positive memory fixture | Legacy lesson fragment setup values not injected into complete programs; generic starting setup still tested on standalone |
| `workspace-identity.spec.js` | canonical 2.3 current lesson/exercise identity vs standalone project fullscreen plus existing standalone identity | Obsolete redundant visible lesson chrome intentionally hidden by accepted canonical shell |
| `playground-execution.test.js` | Public arbitrary bare-metal import rejected; exact historic allocated positive calculation directly retained under original technical corpus helper | No browser target activation, no unsupported runtime experiment |
| NEW `playground.spec.js` optional record transfer | Actual four ordinary original cases in complete independent program at explicit result breakpoint; current source export; all arrays allocated and bounded | No hidden wrapper or reporter; optional, not counted in course progress |
| Other static dependency ledger rows | Historical `counter-wrap.test.js`, `iv-v-objective-followups.test.js`, `pico2-diagrams.test.js`, `playground-projects.test.js`, `transfer-guide.test.js` remain as source/fixture/negative-link technical assertions | They do not require live legacy routes. No historical unsafe fault replay added. |

Full exact-head CI, inventory and independent review remain necessary. This
migration is not an acceptance waiver.

Native test discovery comparison: baseline **910** project/file/title identities; final **912**, zero missing, exactly the two record-transfer project identities added. The baseline test-only worktree uses the shared product fixture files for discovery; no baseline test depends on executing a route to register its identity.
