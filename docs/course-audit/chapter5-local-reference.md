# Chapter V local 5.1–5.5 call and stack reference — #45

Draft-only local review following the independently accepted bounded actual
production worker proof ([#45 checkpoint](https://github.com/snowch/riscv-assembly-lab/issues/45#issuecomment-7305839509)).
No new default catalogue routes, no activation of the remainder of Chapter V,
no independent UX acceptance or Chapter IV prerequisite claim. All original executable instructions in the six complete authored assembly drafts
are unchanged; the normal-result correction adds a visible `inspect_result:`
label after the actual result copy and before exit. The five local review
routes use the common adjacent production workbench, full editable source,
actual Session/worker, normal drafts, restore/undo and exact download. The
temporary preview selection is removed when integrating the whole approved
chapter on accepted prerequisites, not published as another learner mode.

Replay from an exact checkout:

```sh
node --test tests/call-stack-reference.test.js tests/chapter5-authored-content.test.js tests/chapter5-call-stack.test.js
node tools/build-course.js --review-callstack
node tools/build-site.mjs
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
 --config=.playwright-callstack-reference.config.js --workers=1
npm run build && npm run check:assets
```

Normal build removes only the five generated local-preview directories
carrying their explicit marker, and restores the normal course catalogue.
It must not publish the local preview package.

The observer decodes only the actual linked JAL ra, JALR x0,0(ra),
ADDI sp,sp,±16, SD/LD ra,8(sp) and recognized observed integer register writes.
A call is attributed only when an actual single-step trace joins consecutive
worker pauses in this build and activity; actual PC and ra are compared
with a separately labeled decoded target and next sequential address.
A frame annotation is shown only after a trace-confirmed allocation where
actual sp changed by 16. The current slot is the actual eight observed bytes
at current sp+8, not a promise that it holds a valid return address.
Padding is unspecified. After deallocation the captured old saved bytes
remain clearly historical with actual prior pause/PC/address, never a
live frame. Reading the disclosed historical record cannot execute/advance
the worker. Unknown bytes remain unavailable; arbitrary edits do not infer a
call stack. Stale/edit/error/stop/finish and activity changes clear live
results. A missing-save negative result is bounded and actual, not an
assumed fault address. Repair uses a new real caller and exact complete
source; the same actual stack/return observer is reused.

The #89 normal-result correction uses the accepted adjacent workbench action
row. Successful 5.1, both 5.2 drafts, 5.3 and repaired/reference 5.4 use
**Run to result** as the primary action; Start debugging remains directly
available for an actual manual instruction trace. The unmodified missing-save
starter instead offers the bounded manual debugging path. Editing that same
draft to repair the save enables the normal result action without replacing
the student's source. The actual worker stops at the unique linked
`inspect_result` before exit and displays actual t2, t3 when the source
copies the sentinel, and equality of the actual entry/current stack pointer.
No step or live frame is inferred from a direct result pause. Missing or
ambiguous labels, source edits, Stop and exit cannot leave stale live results.
The direct edited-result viewport matrix complements rather than replaces
the manual instruction trace evidence.

The independent bounded #45 approval of 84e7ebb after hosted CI permits local
single-file integration only. The new 5.4 secondary complete worked/repair
drafts use explicit JAL instructions. Unlike the original nested example,
sp+0 is not padding: classify the actual saved s0 only after a consecutive
linked SD and matching observed bytes. For 5.5 the caller's actual ninth
argument and recursive saved n use separate observed offset-zero stores;
the observer counts consecutive confirmed reservations/releases, never
inferred stack metadata. Direct Run reports actual s1/s0/s3 for the
secondary 5.4 and actual s1/s2/s3 for 5.5, with entry/current SP equality.
Earlier captured bytes remain explicitly historical. Existing manual and
normal result reference behavior is retained.

Chapter V's 5.7 authored support is separately qualified; explicit multi-file
UX, remaining 5.6–5.8, Chapter IV and integrated independent review,
coherent canonical catalogue, independent integration CI/review and actual
published smoke remain mandatory. No default learner-facing propagation
or final READY_FOR_REVIEW claimed here.
