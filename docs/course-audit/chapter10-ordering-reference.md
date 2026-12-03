# Chapter X local-only conceptual reference 10.5/10.6

B scope #103 SPEC_READY on existing #106, after retained local normal 10.2 reference f98f7fb7. The prior independent bounded actual 10.1/10.3 disposition remains unchanged. This work implements only the authored pure models: not a runtime, CPU scheduler, exhaustive RVWMO enumerator, hardware coherence protocol, or claim that QEMU exhibits a weak observation. No formal herd check; no actual target execution.

- 10.5 direct data/order inputs and two fence choices. The exact bounded H1 set includes flag0/no data read, flag1/initial data0 and flag1/written data, with flag1/data0 forbidden only for both correct orderings and data-before-flag in this model. Both independent fresh values (-7, 99), reversed stores, chronological Back and Reset work. The optional textual program-order graph and reads-from table expose the precise relation without crossing arrows; forbidden observations do not appear in the reads-from table.
- 10.6 choose observer A/B and direct read X=0/1/2, Y=0/1. The fixed actual model write labels are X initial0 → H0:1 → H0:2, Y initial0 → H1:1. Per-location order is checked independently per observer; after X=2, X=1 is forbidden and previous view retained. Different permitted X/Y visibility orders do not imply cross-address coherence. The compact accessible table and explicit read timeline include rejected attempts; Back reverses an attempt, Reset clears views.
- Uses existing conceptual performance card styling, canonical navigation and completion, with chapter-specific code only; no Run/Step, worker, executable source or common controller on these model routes. Authored pinned references are linked under change/compare.

## Separate opt-in reproduction

```sh
node tools/build-course.js --review-hartpair --review-reservation --review-ordering
node tools/build-site.mjs
CHROMIUM_PATH=/usr/bin/chromium ORDERING_EVIDENCE=/tmp/ordering \
  npx playwright test --config=.playwright-ordering-reference.config.js
node tools/build-course.js
node --test tests/chapter10-model.test.js tests/chapter10-ordering-production.test.js tests/chapter10-authored.test.js tests/chapter-navigation.test.js
```

Ordering flag alone: 101 lessons, only 10.5 and 10.6 in X. Prior actual flags unchanged: 102 lessons, only 10.1, 10.2 and 10.3. Combined preview: 104 lessons / 430 verified release files (59.9 MB), with no 10.4/10.7/10.8 activation. Default generation restores 99 lessons and all tracked generated HTML/catalogue exactly, no X routes.

## Focused actual local evidence

16/16 Node passes including both production models and default navigation. The 10.5 table compares 24 combinations of three data values, both store orders and both fence toggles against authored fixtures. 10.6 checks actual read-history transformations including rejected attempts and both observers.

2/2 Chromium generated-route cases passed at 360×800, 768×1000, 1024×900, 1440×1000 in both light/dark (16 profile/scenarios). Keyboard controls, fresh values, exact readings, Back/Reset, relation/timeline table and absent CPU workbench checked. 360 CSS pixel action/result/table bottom coordinates: 10.5 549.59/603.13/744.77; 10.6 576.23/679.70/792.31 in both themes, zero horizontal overflow, no shrinking type. The full focused screenshots retained in the worktree's local evidence path (/dev/shm/chapter10-ordering-evidence); compact checked-in [evidence](../review-evidence/chapter10-ordering-local/) includes 4 representative narrow captures, exact geometry and Node results. Source tree restored to default after testing; .build/site retains opt-in test preview.

No push, remote candidate change, canonical activation, new PR, chapter acceptance or exact hosted CI claim. Independent scoped UX disposition, #101 accepted-base coordinated restack, current full CI and remaining chapter acceptance gates are outstanding. Existing actual 10.1/10.2/10.3 separate approvals/gates preserved; no runtime/fault/privilege or other executable scope touched.
