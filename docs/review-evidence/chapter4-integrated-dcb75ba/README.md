# Chapter IV local integration evidence (not release approval)

Product head: dcb75ba553a6d230cf4eb68caf90ece02314c791 on accepted main
f1d2b62a6711dadc10dbded32c6c0250d7c1ef71. The evidence-only commit descends
from that exact head; it is not PR product code. Local release
7e0107389e9c3dcee9f4dc8bfd4e693eee7983438ddd3ef0f14471711d0e787f contains
90 lessons, 19 modules and 366 verified files. Production generation
remains unchanged (82 lessons); no Chapter IV route is activated by default.
4.4 is not generated, pending independent selected-runtime disposition.

Reproduction:
- `npm run build:course` (default generated paths unchanged),
  `node tools/build-site.mjs`, `npm run check:assets`.
- `node --test tests/chapter4-observation.test.js tests/ldst-reference.test.js tests/chapter4-authored-content.test.js`.
- `RISCV_QEMU=<qemu-riscv64 path> node tools/check-course.js --native-only`.
- `node tools/build-course.js --review-chapter-iv && node tools/build-site.mjs`.
- `CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config playwright.chapter4-review.config.js --project=desktop --workers=2`.
  Phone selected: 4.1, 4.3, 4.7, 4.9; separate review server port 4340.
  Exact 4.2 selected regression: existing tests/review/ldst-reference.spec.js
  on the same packaged review catalogue, 360 light and 1440 dark plus
  edited actual fallback and offline execution.
- Full prior 4.2 regression log is explicitly labeled 3cb72ea, not current
  head; exact accepted independent 5c4bbe3 evidence remains linked in #86.

Live screenshots record actual source, execution and observations, with
fresh direct 360/768/1024/1440 light/dark samples for the representative
instruction and result flows. Other screenshots resize the same actually
observed current pause; they are geometry checks, not independent fresh
executions at each size. The expanded detail screenshot used actual linked
array bytes and the real details disclosure at 360. B's independent source
case logs are labeled separately. The C positive-only selected-main
qualification remains in #73 comment 7334597117, not a new runtime change.

No READY_FOR_REVIEW: 4.4 disposition, full exact hosted CI, integrated
independent review, canonical activation/replacement and publication remain.

Results on exact product head: 10/10 desktop integrated tests, four
selected phone tests, four selected LD/ST reference tests, 17/17 focused
Node tests, 57 native examples and 196 native cases (no failures), 46
pinned assets and reproducible boot checkpoint. Full prior LD/ST regression:
13 passed, 9 intentional duplicate matrix/offline skips. All 64 paused
geometry cells and 16 fresh direct action cells: zero source/action gap,
zero action/feedback gap, zero document overflow. Both fresh direct
observation targets entirely in view without test-side post-action
scrolling, with the editor and action row visible. 4.9 nine-column table
has keyboard-scrollable labelled region, no whole-page overflow; expanded
reversal byte detail verified actual 40 bytes at 360 px. Actual offline
edited source reload/replay/export passes.
