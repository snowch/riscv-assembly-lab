# Exact local Chapter IV objective/normal alignment amendment

Product head: 0f214b2fa5de00d764ebf1956fec0046b6fad982, accepted main
f1d2b62a6711dadc10dbded32c6c0250d7c1ef71. Evidence-only commit descends
from the exact product head; the product PR remains draft.
Architect specification #73 comment 7335274265 is controlling.
Local-only review: 91 lessons / 19 modules / 369 verified files,
release 5d7afee8ec0cfb0cf6067620364ddf55df4daf20470b07624575eeb72ff81d26.
Normal generated route catalogue stays 82 lessons; 342 verified files.
No inaccessible-address activity is generated or newly executed.
Selected runtime WASM SHA256
cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976
matches C's accepted positive normal-data identity. No runtime change.

B supplied exact widened-unsigned-array source SHA256
ff1210b46e285aabeca35456a212e582f797243707bf64f074006ba0e359b71f
and early-zero-halving source SHA256
598100d637189b515e6cedc101ad52b76ebcec75270f5ea06c7b508658e4b1bd.
Their independent repair starters and case configs are in the product
commit, as are positive SH/LHU, offset-one LBU and LD/SD all-ones
regressions. The UTF-8 row is actual source bytes, not a reporter.

Commands:
- `npm run build:course` then `node tools/build-site.mjs` and
  `npm run check:assets`; default generated paths byte-identical.
- `node --test tests/chapter4-observation.test.js tests/chapter4-authored-content.test.js tests/ldst-reference.test.js tests/iv-coverage-followups.test.js tests/chapter4-equivalence-regressions.test.js`
- `LD_LIBRARY_PATH=<native-binutils-libdir> RISCV_NATIVE_PREFIX=<native-prefix> RISCV_QEMU=<qemu-user> python3 tests/fixtures/iv-coverage-qemu.py`
  (explicit test-side Linux assertion/exit adaptation, not learner source).
- `node tools/build-course.js --review-chapter-iv && node tools/build-site.mjs`
- `CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config playwright.chapter4-review.config.js --project=desktop --fully-parallel --workers=2`
  Selected mobile-context subset uses the same config on separate port 4340.
Actual direct viewport samples are fresh normal Run or Start/Step actions,
not post-action test scrolling. Other paused captures resize the same
actual observation; geometry and actual action assertions are distinct.
No READY_FOR_REVIEW or merge: exact full hosted CI, independent review,
accessibility activity disposition, canonical activation/replacement and
published smoke still remain.

Actual exact-head results: 17/17 desktop integrated tests, 4/4 selected
mobile-context tests (4.7 UTF-8, 4.4 positive target, widened array and
early-zero), 4/4 selected 4.2 reference regression tests, 23/23 Node
groups including B's real 44-case fixtures, 57 independent native QEMU
checks (correct, expected wrong, recorded wrong and repair), 46 pinned
assets and reproducible checkpoint. Both saved-release offline tests
pass, including 4.4 edited target, stale/assembler-error/reset and
exact export, widened array and early-zero actual offline execution and
export. 4.4 repaired guard-to-result paths prove 0/1 actual LD counts;
unrepaired mask is inspected and stopped before load. The huge wrong
early-zero source is inspected for one real branch and stopped before
any shift; finite wrong case and repaired results are observed.

104 measured geometry cells: 64 resize-at-real-pause, 16 fresh original
reference actions, 8 fresh 4.4 positive target Start/Step, 16 fresh
widened/early-zero corrected Run cases. All source/action and
action/feedback gaps are 0px, all document overflow 0; direct action
and complete primary actual observation targets in viewport. 131
actual screenshots, including 360px expanded actual selected/sum load
address trace. Exact hosted CI 46814257533 is in progress at handoff.
