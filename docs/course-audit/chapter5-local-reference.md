# Chapter V local 5.1–5.4 call and stack reference — #45

Draft-only local review following the independently accepted bounded actual
production worker proof ([#45 checkpoint](https://github.com/snowch/riscv-assembly-lab/issues/45#issuecomment-7305839509)).
No new default catalogue routes, no activation of the remainder of Chapter V,
no independent UX acceptance or Chapter IV prerequisite claim. All original
complete authored assembly sources are unchanged. The four local review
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

Normal build removes only the four generated local-preview directories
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

Chapter V's 5.7 authored support is separately qualified; explicit multi-file
UX, all remaining 5.5–5.8, Chapter IV and #45 local independent review,
coherent canonical catalogue, independent integration CI/review and actual
published smoke remain mandatory. No default learner-facing propagation
or final READY_FOR_REVIEW claimed here.
