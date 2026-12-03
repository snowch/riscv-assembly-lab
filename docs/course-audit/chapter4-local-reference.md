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

## Integrated local-only Chapter IV checkpoint

Architect handoff [7334299629](https://github.com/snowch/riscv-assembly-lab/issues/39#issuecomment-7334299629)
accepts the 4.2 local reference at 5c4bbe3934e13be0e7582e594a7d654a12b95fe9.
The A-owned generator flag `--review-chapter-iv` now creates one local
chapter navigation group in the same canonical catalogue model; ordinary
production generation does not activate any Chapter IV route. Use
`node tools/build-course.js --review-chapter-iv` and the existing release
packaging/verification flow, then `playwright.chapter4-review.config.js`.
The exact 4.2 reference is reused without composition changes.

| Unit | Route slug | Current local observation |
|---|---|---|
| 4.1 | addresses-and-values | actual linked addresses and LD values, consecutive Step |
| 4.2 | load-store-eight-bytes | independently accepted eight-byte reference |
| 4.3 | memory-widths-and-endian | actual width, signed offset, load result and store byte differences |
| 4.4 | alignment-and-target-behavior | bounded baseline, in-object target Step and repaired mask/bounds path; inaccessible-address activity withheld |
| 4.5 | array-indexing | actual count, sum, extrema; separate approved exclusive-count and widened unsigned word/read repair complete drafts |
| 4.6 | pointer-reversal | actual named array and guards, reversed values from current captured bytes |
| 4.7 | bounded-strings | actual scanned length/status and destination bytes |
| 4.8 | record-layout | actual linked records and resolved selected fields |
| 4.9 | array-string-library | actual caller state/destination; deliberate complete reference draft unlocked after execution attempt |

No separate snippet/reporter, no theoretical fallback values. Named ranges
are derived from the same linked ELF and current worker memory snapshot;
unavailable bytes/ranges remain unknown. Current and last instruction
readings use actual disassembly and consecutive real Step evidence. No
new runtime artifacts or legacy-route retirement. This is an intermediate
integration checkpoint; 4.4 accessibility disposition, full exact-head CI, an independent integrated
review and published smoke remain outstanding.

## Bounded 4.4 and objective coverage amendment (7335274265)

The independent architect [SPEC_READY](https://github.com/snowch/riscv-assembly-lab/issues/73#issuecomment-7335274265)
cleared the selected current-main positive in-object 4.4 behavior only.
The local review catalogue includes 4.4 baseline, normal target and repair.
The inaccessible-address authored activity is not included in generated
lesson data. Actual t3 alignment remainder is distinct from the repair
accepted-load flag; actual mask result and a contiguous observed guard-to-result
Step record establish load/no-load evidence. Run to result alone is not
an instruction trace. Genuine alignment, bounds and accessibility remain
separate; no general timing or runtime selection claims.

The same amendment supplies the complete 4.5 widened unsigned array/indexed
read and 2.11 early-zero halving worked and independent repair sources.
The review-only generator includes these as separate named drafts, not
routes. The normal catalogue does not activate them before integrated
acceptance. For 4.5, actual selected and summation addresses are available
only from consecutive real Step evidence; invalid selection flag and
placeholder are distinct. For 2.11, inspect the wrong huge-count draft
only through the first manual branch, stop, and use finite wrong cases or
repair before completing. Actual shift count is from linked Step evidence,
not elapsed wall time. 4.7 adds the specified UTF-8 byte-count case.

Canonical candidate supersedes the local-only build flags after architect
#73/7339860063. The normal generated catalogue contains all nine IV routes
and the 2.11 early-zero follow-up; the ten mapped superseded learner routes
have no current alias. The earlier review commands/evidence remain
historical. Canonical IV action/reference tests now run in the full browser
suite, including package-backed offline checks; the 4.4 bridge is text only
and the required actual accessibility experiment remains in XI.
