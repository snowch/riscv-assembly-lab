# Final clean-break objective and route disposition (#76/#79)

Binding [#76 SPEC_READY 7406513070](https://github.com/snowch/riscv-assembly-lab/issues/76#issuecomment-7406513070), [independent XIV exact integrated approval](https://github.com/snowch/riscv-assembly-lab/pull/115#issuecomment-7410658240), [guarded XIV merge](https://github.com/snowch/riscv-assembly-lab/pull/115#issuecomment-7410665818). Exact baseline `2e6347f0ef7f8bfb9b990dfe7082b0c8722f7734` is 146 numbered/legacy catalogue entries = 118 canonical + 28 legacy, with all 14 chapters integrated. The earlier 32 retired IDs are absent. The final candidate intends 118 canonical numbered lessons, 0 legacy, 60 preserved historical source/case records, and the existing standalone Playground, workbench and optional Pico guide(s). Final exact generated inventory, ordinary actions, current transfer/export/offline, accessibility, no dangling routes/aliases, full CI and independent integrated acceptance/actual publication smoke must verify this, not merely assume the target. XIV publication must be independently accepted before final cleanup merges. The [complete route CSV](ux-route-ledger.csv) has 181 unique rows = 118 canonical + 60 historical + 3 standalone guide/Playground. New transfer sections are optional within existing guide/workspace, not additional numbered lessons.

## 28 authorized candidate retirements

Each current objective mapping is contingent on actual coverage, existing regression assertion preservation and independent final acceptance. The historical exact case fixtures remain separately; current learner activity may use different literal register names, but no required objective loss. All 28 old roots retire only in the coherent verified product. No compatibility aliases.

| Old route | Original source / historical cases | Approved replacement and verified existing scope or new candidate delta |
| --- | --- | --- |
| addition-wraps | `content/state-arithmetic.json`; 3 | 2.3 — Existing add-subtract visible fixed-width add/sub; preserve wrapping cases and live checks. |
| carry-without-flags | `content/state-arithmetic.json`; 4 | 2.4 — Existing carry-overflow distinguishes actual unsigned carry and no flags; preserve four combinations and fresh cases. |
| signed-overflow | `content/state-arithmetic.json`; 4 | 2.4 — Existing carry-overflow distinct signed range and four combinations; existing repair. |
| elapsed-time | `content/state-arithmetic.json`; 3 | 2.4 — Existing real elapsed-ticks complete draft; added exact approved MAX−2→3=6 and original fresh 40→53=13, MAX−4→3=8, 19→19=0 in existing table. Actual final candidate verification pending. |
| bit-masks | `content/state-arithmetic.json`; 3 | 2.6 — Existing change-selected-bits and actual status-bit mask. Retain selected-bit/fresh cases. |
| set-clear-toggle | `content/state-arithmetic.json`; 3 | 2.6 — Existing change-selected-bits AND/OR/XOR, preserve separate correct current outcomes. |
| logical-shifts | `content/state-arithmetic.json`; 3 | 2.7 — Existing shift-and-sign + independently published packed-field complete follow-up (#118). |
| arithmetic-shifts | `content/state-arithmetic.json`; 4 | 2.7 — Existing shift-and-sign explicitly distinguishes sign-fill and negative floor vs DIV truncation. Retain actual signed edges. |
| compare-values | `content/control-memory.json`; 3 | 2.8 — Existing compare-same-bits actual Boolean; migrate current prediction/debug/draft/transfer tests to real visible canonical task. |
| signed-unsigned-comparison | `content/control-memory.json`; 3 | 2.8 — Existing compare-same-bits paired SLT/SLTU and shared bits. |
| branch-paths | `content/control-memory.json`; 4 | 2.9 — Existing branch-next-pc actual taken/fall-through; priority-conditions complete follow-up #118 retains remapped result cases. |
| choosing-maximum | `content/control-memory.json`; 3 | 2.9 — Existing unsigned-maximum complete follow-up #118, not merely primary minimum; preserve fresh old cases. |
| counting-up | `content/control-memory.json`; 4 | 2.11;4.5 — Primary inclusive sum not sufficient; approved existing exclusive-count 4.5 complete follow-up has old n0/1/5/8 =0/0/10/28 (#119). |
| counting-down | `content/control-memory.json`; 4 | 2.11 — Existing countdown-halving #118 complete follow-up and retained zero guard; preserve exact old countdown cases. |
| test-before-body | `content/control-memory.json`; 3 | 2.11;14.3 — Actual 2.11 N=0 pre-test path; added concise conceptual post-test one-attempt contrast; independent XIV 14.3 ordinary zero/null no-read, actual bounds and corrected scaffold, reduced live-fault experience explicitly accepted. |
| products | `content/products-functions.json`; 3 | 2.12 — Existing multiply-halves and product-accumulation complete follow-up (#118). |
| high-products | `content/products-functions.json`; 3 | 2.12 — Existing multiply-halves signed/unsigned/mixed high halves, current actual cases. |
| division-remainders | `content/products-functions.json`; 4 | 2.13 — Existing divide-and-remainder signed/unsigned, zero and signed min architecture cases. |
| safe-scaling | `content/products-functions.json`; 4 | 2.13 — Existing guarded-scaling complete follow-up (#118) with exact scale-before-divide case manifest, not merely DIV. |
| debug-loop-boundary | `content/debugging.json`; 3 | 14.3 — Independent XIV 14.3 exact integrated acceptance: conceptual historical contrast and actual ordinary corrected nested/in-range repair, actual return and zero-count/no read; no archived invalid/fault run. Reduced live experience explicitly approved. |
| debug-return-address | `content/debugging.json`; 3 | 14.3 — Independent XIV 14.3 exact integrated acceptance: conceptual historical contrast and actual ordinary corrected nested/in-range repair, actual return and zero-count/no read; no archived invalid/fault run. Reduced live experience explicitly approved. |
| c-loops | `content/c-xv6-appendices.json`; 4 | 6.7 — Existing approved countedLoop secondary project in mixed-project-repair, actual independent counted C evidence. |
| checked-addition | `content/c-xv6-appendices.json`; 4 | 2.4;5.6;6.7 — Actual defined pre-add unsigned saturation is already the approved 6.7 saturationPolicy two-file project, not present as such in 5.6. Preserve 2.4 carry and 5.6 C/ABI context plus 6.7 exact legacy saturation cases and current actual tests; no signed overflow. |
| complete-assembly-program | `content/c-xv6-appendices.json`; 0 | 1.1;1.4;1.7;5.1 — Published full source opening and existing leaf-call helper stdout complete follow-up #119/#132, legacy technical expected bytes retained. |
| trip-computer | `content/c-xv6-appendices.json`; 4 | optional Playground linked 4.8/5.2 — Optional complete independent Playground transfer: original ordinary body/cases with visible inputs/data/entry/exit and named result; own export, zero count no read. Current actual ordinary positive verification pending. |
| boot-trip-computer | `content/c-xv6-appendices.json`; 0 | optional external transfer linked 14.6 or existing bare-metal guide — Optional archived complete source/linker external threshold/decimal transfer; historical exact baseline source unchanged, three fresh intended reading totals retained. No browser Run or physical claim. External expected vs recorded/learner current evidence distinct. |
| twos-complement | `content/c-xv6-appendices.json`; 4 | 2.2 — Existing one-pattern-two-readings negation and 8-bit vs XLEN interpretation; retain exact old fixed-width cases. |
| riscv-and-arm | `content/c-xv6-appendices.json`; 3 | optional non-executable guide linked 2.4/2.5 and lab hub — Optional guide conceptual NZCV, Boolean carry, W width, unsigned branch and ISA/ABI/environment; links to actual canonical RV64 evidence and existing verified external Arm course; no Arm browser execution. |


Actual independently accepted source/evidence for exact scale-before-divide (all original cases in `content/chapter-2/followup-objectives/manifest.json`) is [#118 final publication 7338571706](https://github.com/snowch/riscv-assembly-lab/pull/118#issuecomment-7338571706); defined unsigned saturation is the already accepted actual 6.7 secondary `content/chapter-6/followup-objectives/saturation-policy/cases.json` and `tests/chapter6-saturation-policy.test.js` (all four old cases), linked with actual 2.4/5.6 context, not a duplicate project. Counting-up exclusive bound and 5.1 helper have [approved #119](https://github.com/snowch/riscv-assembly-lab/pull/119#issuecomment-7361246512) and [corrected published #132](https://github.com/snowch/riscv-assembly-lab/pull/132#issuecomment-7367991042). Keep real current assertions and original technical corpus.

## 32 already retired mappings

| Old ID | Existing generator mapping | Exact introduction main / PR |
| --- | --- | --- |
| memory-bytes | 4.1;4.3;4.7 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| loads-and-stores | 4.2 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| load-widths | 4.3 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| narrowing-stores | 4.3 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| array-addresses | 4.5 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| debug-load-width | 4.3;2.12 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| zero-terminated-strings | 4.7;4.9 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| sum-array | 4.5 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| stopping-sentinel | 2.11 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| debug-memory-boundary | 4.4;11.7 | `8e2877d5c5b91df478caf90541fe6faf018663e1` [PR](https://github.com/snowch/riscv-assembly-lab/pull/86) |
| calls-and-returns | 5.1;5.2 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| preserving-return-address | 5.4 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| stack-frames | 5.3 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| recursive-progress | 5.5 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| c-return-values | 5.6 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| c-decisions | 5.6 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| c-memory | 5.7 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| c-integer-widths | 5.7 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| c-overflow-contracts | 5.6 | `77915ffc8386e1ce5e24f1df84a3935e378e5079` [PR](https://github.com/snowch/riscv-assembly-lab/pull/89) |
| addition | 1.5;2.3 | `efda77f22cc58ccaad409d159f14fc2b1c997a4c` [PR](https://github.com/snowch/riscv-assembly-lab/pull/132) |
| constants-and-inputs | 2.3 | `efda77f22cc58ccaad409d159f14fc2b1c997a4c` [PR](https://github.com/snowch/riscv-assembly-lab/pull/132) |
| register-reuse | 2.3 | `4a3161f8298bdfd2c11708f66b206f404c7e2923` [PR](https://github.com/snowch/riscv-assembly-lab/pull/131) |
| instruction-order | 1.2;2.3;3.6 | `4a3161f8298bdfd2c11708f66b206f404c7e2923` [PR](https://github.com/snowch/riscv-assembly-lab/pull/131) |
| zero-register | 1.2;2.3 | `4a3161f8298bdfd2c11708f66b206f404c7e2923` [PR](https://github.com/snowch/riscv-assembly-lab/pull/131) |
| hexadecimal | 2.1 | `4a3161f8298bdfd2c11708f66b206f404c7e2923` [PR](https://github.com/snowch/riscv-assembly-lab/pull/131) |
| signed-readings | 2.2;2.8 | `4a3161f8298bdfd2c11708f66b206f404c7e2923` [PR](https://github.com/snowch/riscv-assembly-lab/pull/131) |
| building-constants | 3.4;3.5 | `4a3161f8298bdfd2c11708f66b206f404c7e2923` [PR](https://github.com/snowch/riscv-assembly-lab/pull/131) |
| word-arithmetic | 2.5 | `4a3161f8298bdfd2c11708f66b206f404c7e2923` [PR](https://github.com/snowch/riscv-assembly-lab/pull/131) |
| floating-point-bits | 8.1;8.3;2.7;4.3 | `0bffcc06798fa79e296488bd9f747b8b03ac0241` [PR](https://github.com/snowch/riscv-assembly-lab/pull/100) |
| system-calls | 1.4;11.3;11.9 | `d824585a7e49a2efcf8eef60598829d844fdc796` [PR](https://github.com/snowch/riscv-assembly-lab/pull/107) |
| elf-entry | 1.3;5.1;5.2;11.2 | `d824585a7e49a2efcf8eef60598829d844fdc796` [PR](https://github.com/snowch/riscv-assembly-lab/pull/107) |
| memory-protection | 4.4;4.7;11.7 | `d824585a7e49a2efcf8eef60598829d844fdc796` [PR](https://github.com/snowch/riscv-assembly-lab/pull/107) |


All prior rows have independently accepted publication evidence in the CSV. In particular the XI ordinary positive/classification replacement resolves the prior IV pending boundary objective as independently scoped; no historical fault replay. The old technical source records remain.

## Old→new test dependencies

Preserve the original current test inventory and meaningful assertions with explicit mapping; reconcile final exact test list, dynamic/catalogue-dependent cases and live behavior. Static inspection at the XIII/then XIV base found 64 literal old-ID references in 27 tests/tools. This is not an execution result, nor license to delete/skip tests. Actual tests in the integrated candidate and independent review must establish equivalence or explicit disposition.

- `addition-wraps`: `tests/browser/chapter-navigation.spec.js`, `course.spec.js`, `lesson-navigation.spec.js`, `optional-exercise.spec.js`, `shared-course.spec.js`, `editor-workbench.spec.js`, `unified-workspace.spec.js`, `workspace-identity.spec.js`, `update-course.spec.js` → actual canonical 2.3 current complete source/workbench controls, nearby canonical nav successor, current edits/real output/undo/export/import/offline/update semantics. No hidden setup or fragment-only prediction shim. Use accepted Playground for route-independent transfer/control assertions where appropriate; actual old predictor exercise behavior needs equivalent or explicit agreed disposition. `counter-wrap.spec.js` and `tests/counter-wrap.test.js` → canonical 2.3 wrap and 2.4 elapsed current assertion plus retain original corpus assertions. `tests/chapter-navigation.test.js` and generator references → required 118 canonical, zero active legacy; test exact absence of all 60 old routes/aliases and links, original corpus 60, preserve optional/nonlesson distinctions and full nav.
- `compare-values`: `tests/browser/addition.spec.js`, `clarity-feedback.spec.js`, `course.spec.js`, `debugging.spec.js`, `playground.spec.js`, `shared-course.spec.js`, `update-course.spec.js` → canonical 2.8 real comparison or 2.3/approved Playground for generic current workspace behavior, preserve same meaningful prediction, actual state/draft/current identity, debugger and archive assertions; do not rerun unrelated historical negative probes. `tests/playground-projects.test.js` → preserve corpus and actual transfer assertions with canonical complete-source project semantics.
- `elapsed-time`: `tests/browser/elapsed-flow.spec.js` and `tests/counter-wrap.test.js` → actual 2.4 elapsed draft, current cases noted above; preserve actual wrapped result and shared controls.
- `arithmetic-shifts`: `tests/browser/course.spec.js` → canonical 2.7 actual signed shifts/reading; preserve actual progression/edge assertions.
- `branch-paths`: `tools/branch-reference-markup.js` → ensure actual canonical 2.9 reference only; remove route-dependent old fragment composition only once migrated.
- `counting-up` / `complete-assembly-program`: `tests/iv-v-objective-followups.test.js` → retain exact technical corpus references and established canonical actual checks, not delete.
- `trip-computer`: `tests/browser/course.spec.js` / `chapter13-host-reference.spec.js`, `tools/check-chapter13-host-correction.mjs` → current approved optional Playground exercise and exact historical archive link/guide path, not old required route. Keep old fresh cases in technical corpus and actual export/real ordinary calculation test.
- `boot-trip-computer`: `tests/browser/course.spec.js`, `tests/pico2-diagrams.test.js`, `tests/playground-execution.test.js`, `tools/build-course.js` → approved optional external transfer, separate ordinary qualified external evidence not inferred current browser run; preserve existing current actual bare-metal Playground 12.x tests where they cover accepted profile, historical archived source/artifact and diagram/link checks; specifically reconcile any legacy browser behavior that cannot be retained under approved target scope with architect before removing.
- `riscv-and-arm`: `tests/browser/transfer-guide.spec.js`, `tests/transfer-guide.test.js`, `tools/build-course.js` → optional non-executable comparison guide section and real canonical links; preserve verified actual navigation/guide accessibility/content and correct ISA contrast assertions.

Literal scan is a starting inventory, not the full dynamic Playwright test inventory. A and B must retain stable test identities or gain explicit review disposition and compare aggregate inventory after generated changes. Never skip old assertions because route disappears; preserve current behaviour on a legitimate canonical page or archive technical fixture. No old routes/aliases, no migration adapters. Keep immutable original corpus separate.

## Final transfer and evidence limits

The integrated record exercise is linked from 4.8 and 5.2 and uses complete visible source, ordinary bounded data and real named result before explicit exit. The optional archived source/linker threshold–decimal external transfer is linked from 14.6 / workbench guide, not a new browser runtime. Its original labels remain historical source identity; learner edits/expected totals are not already observed current results. 14.6 own exported ELF external debugger instructions inspect actual literal s0/s1/s2 and named allocated output/guards at inspect_result, UART alone is progress. Arm comparison is conceptual and linked from 2.4/2.5 plus hub/reference where appropriate; external Arm course remains separate. XIII physical board untested and existing guide/technical archive retained separately. No new numbered lesson, legacy compatibility route, or unsupported execution/physical claim.

All prior independent exact chapter review/publication records are in the route CSV, and the XIV current exact merge/approval is recorded there with actual publication acceptance still pending as of preparation. #129 final evidence synthesis: [shared workbench reuse](shared-workbench-reuse.md). Final exact hosted CI, independent integrated UX/runtime review, protected merge, actual final publication smoke and architect closure remain mandatory.
