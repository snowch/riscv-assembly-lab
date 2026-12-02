# Chapter IV local 4.2 LD/ST reference — #44

Draft-only local review, based on the architect's bounded technical checkpoint
[7305838846](https://github.com/snowch/riscv-assembly-lab/issues/44#issuecomment-7305838846).
No learner activation in the default catalogue or release; no Chapter III
or 4.1 merge/acceptance claim. The architect-approved #44 correction formats the same three data values as
separate editable declarations; the real linked loadable section bytes,
addresses and instructions are unchanged. The local review package uses exactly the eventual canonical 4.2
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

## Local reference correction (architect 7333190247)
Format the existing three data declarations on separate lines with compact
two-space data indentation only; the entire second literal must be readable
in the visible 360px editor without horizontal scrolling. The test measures
the actual DOM glyph range, uses the visible editor keyboard selection to
replace the literal with `0xff`, then observes real LD/SD and unchanged
guard/source bytes. Retain the original starter and all existing fresh,
signed-offset, zero-store and generic fallback cases. Every direct
360/768/1024/1440 light/dark cell now executes both the genuine edit and
the original starter; after-LD/after-SD adjacent action and actual observation
geometry is checked without post-action test-side scrolling. The exercise
copy specifies an equivalent base-and-offset transformation preserving A+8
and A+16, not a faulty starter repair. All other Chapter IV source remains
unchanged.

Current accepted main includes #118; the local generator preserves its
approved follow-up mappings and checkpoint helper, and the ordinary
catalogue and generated routes remain identical. In addition to the prior
focused pure tests, run `node --test --test-name-pattern='4.2' tests/chapter4-memory.test.js`
to independently check actual equivalent ELF loadable sections, symbol
and linked instruction addresses, and the sixteen actual fresh LD/SD
cases. Exact current proof and screenshots are linked in the PR handoff.
