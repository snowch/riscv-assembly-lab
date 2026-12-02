# Chapter IV local 4.2 LD/ST reference — #44

Draft-only local review, based on the architect's bounded technical checkpoint
[7305838846](https://github.com/snowch/riscv-assembly-lab/issues/44#issuecomment-7305838846).
No learner activation in the default catalogue or release; no Chapter III
or 4.1 merge/acceptance claim. All complete authored program bytes are
unchanged. The local review package uses exactly the eventual canonical 4.2
route and existing production lesson, workbench, worker, editable drafts and
release generation. It is opt-in, not an alternative learner mode. Remove the
temporary preview selection when integrating the complete Chapter IV on the
independently accepted prerequisite base. No other chapter or memory reference
has been activated.

Replay an exact clean checkout:

```sh
node --test tests/ldst-reference.test.js
node tools/build-course.js --review-ldst
node tools/build-site.mjs
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
  --config=.playwright-ldst-reference.config.js --workers=1
npm run build && npm run check:assets
```

The last command restores the normal catalogue and removes only the generated
preview directory marked as such. Do not publish the local review package.

The observation decodes the actual linked four-byte LD/SD word (funct3=3),
signed I/S immediate, register operands from the same paused worker, and the
effective address derived from those operands. The data window must match
the actual linked named `lesson_data` symbol and file-backed writable segment
range, and the actual worker's memory address; no fallback region is named
as lesson_data. The intentionally bounded 24-byte display contains the actual
three authored eight-byte rows. Unreadable bytes remain unknown, not zero.
Only a matching single-step trace between consecutive pauses of the same
build/activity can establish an executed reference LD/SD. Addressed bytes
are separate from observed byte differences; same-value stores do not imply
no store, unknown comparisons remain incomplete. Different width, absent
symbol or invalid range degrades to the generic actual debugger, not a
theoretical LD/SD result. No runtime/kernel/toolchain change.

Independent local UX acceptance (including actual viewports/actions, current
draft/export/offline and all fresh cases) remains the #44 gate before wider
memory-pattern reuse. Chapter III and full integrated Chapter IV exact-head
CI, review, canonical navigation and published smoke remain mandatory.
