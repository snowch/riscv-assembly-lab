# Local normal 12.6 observation refinement (not a remote candidate)

Responds to bounded positive UX_REFERENCE_APPROVED comment 7356836492 on #116.
Exact starting product/evidence parent: d8fd791e71c382f1417494a155c7384c7594e027.
No learner activation, no faulty or corrupted-state exercise, no runtime,
toolchain, complete source, linker or shared workspace change.

- Adjacent actual result displays current t2/t0/t1 once in one compact line.
  The same real detailed reading retains full register values; no inferred
  semantic match for a comment-only unrecognized source edit.
- Four individually labelled historical register/address/value rows retain
  the same captured original pause and absolute addresses after subsequent
  actual pauses; they are not inferred from current SP.
- Historical actual Step observations require the immediately previous
  observed pause in the same current build and a numeric consecutive pause ID
  with matching real worker trace endpoints. Same/nonconsecutive pause IDs or
  missing previous current-build observation do not qualify. Stop/edit and
  invalid-build clearing remain; ordinary Run has no retrospective history.

Actual local ordinary positive Playwright: 10/10 pass in 26.9 seconds.
Normal named pauses and exact two-file ZIP; actual direct sentinel edits across
360x800, 768x1024, 1024x900, 1440x1000 light/dark, with editor/action gap 0,
whole-page overflow 0 and actual adjacent result fully visible in each; stop
or benign edit clears live readings. The last case verifies raw actual
readings after an unrecognized comment-only edit, with no history.
Targeted Node UI pause identity test 1/1 passed; no target fault experiment.
Default generator restored the exact old branch's 90 routes and 18 modules
without changing any tracked generated file.

Reproduce from this local branch:
1. node --test tests/trap-reference-identity.test.js
2. node tools/build-course.js --review-trap
3. CHROMIUM_PATH=/usr/bin/chromium node node_modules/playwright/cli.js test --config .playwright-trap-reference.config.js --workers=1 --reporter=line
4. node tools/build-course.js

Current accepted main 77915ffc8386e1ce5e24f1df84a3935e378e5079 introduces
#89 shared project capability and #128 CI independent from this local result.
A read-only git merge-tree at the previous head finds conflicts in the
route ledger, editor, lesson renderer, shared project CSS, workbench controller
and markup, worker, ZIP, generator and navigation. Preserve remote #116 green
46950784822 and current #93 reference review head; coordinated shared owner
integration is required, not a force merge. This local patch is not READY_FOR_REVIEW.
